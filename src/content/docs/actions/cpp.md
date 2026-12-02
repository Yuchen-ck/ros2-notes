---
title: "Actions：C++ 版本"
description: "從 template 一路做到 reject、feedback、cancel 與 Goal Policy"
---

```mermaid
sequenceDiagram
    participant C as Action Client
    participant S as Action Server
    C->>S: Send goal：移動到 (x, y)
    S-->>C: Goal accepted / rejected
    S-->>C: Feedback（持續回報）
    opt 中途取消
        C->>S: Cancel goal
        S-->>C: Response code
    end
    C->>S: Request result
    S-->>C: Result
```

---

### First: create basic template

- Action Server template
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    #include <chrono>
    #include <thread>
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using GoalHandleCountUntil = rclcpp_action::ServerGoalHandle<CountUntil>;
    
    class CountUntilServerNode : public rclcpp::Node
    {
    public:

        CountUntilServerNode()
        : Node("count_until_server")
        {
            this->action_server_ = rclcpp_action::create_server<CountUntil>(
                this,
                "count_until",
                std::bind(&CountUntilServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&CountUntilServerNode::handle_cancel, this, std::placeholders::_1),
                std::bind(&CountUntilServerNode::handle_accepted, this, std::placeholders::_1)
            );
    
            RCLCPP_INFO(this->get_logger(), "Action server has been started.");
        }
    
    private:
        rclcpp_action::Server<CountUntil>::SharedPtr action_server_;
        
        // 1. handle_goal
        //    (goal_callback)
        rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
        {
            (void)uuid;
            return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
    
        // 2. handle_cancel 
        //    (cancel_callback)
        rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Received cancel request.");
            return rclcpp_action::CancelResponse::ACCEPT;
        }
    
        // 3. handle_accepted 
        //   (accepted_callback): server acecpt the goal , then can start to execute the main code.
        void handle_accepted(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            std::thread{std::bind(&CountUntilServerNode::execute_goal, this, goal_handle)}.detach();
        }
    
        // main function.
        void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Executing the goal.");
             
            // Get request from goal
            int target_number = goal_handle->get_goal()->target_number;
            double period = goal_handle->get_goal()->period;
    
            // Execute the action
            int counter = 0;
            rclcpp::Rate loop_rate(1.0 / period);
            for (int i = 0; i < target_number; i++) {
                counter++;
                RCLCPP_INFO(this->get_logger(), "%d", counter);
                loop_rate.sleep();
            }
    
            // Set final state and return result
            auto result = std::make_shared<CountUntil::Result>();
            result->reached_number = counter;
            goal_handle->succeed(result);
    
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilServerNode>();
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
- Action Client template
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using CountUntilGoalHandle = rclcpp_action::ClientGoalHandle<CountUntil>;
    
    class CountUntilClientNode : public rclcpp::Node
    {
    public:
        CountUntilClientNode() : Node("count_until_client")
        {
            count_until_client_ = rclcpp_action::create_client<CountUntil>(this, "count_until");
            RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
        }
    
        // Move the send_goal function to public so that it can be called from the main function.
        void send_goal(int64_t target_number, double period)
        {
            // Wait for the goal.
            count_until_client_ -> wait_for_action_server();
            RCLCPP_INFO(this->get_logger(), "Action server is available.");
    
            // Create a goal.
            auto goal = CountUntil::Goal();
            goal.target_number = target_number;
            goal.period = period;
    
            // Add callbacks
            auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
            options.result_callback = std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
    
            // Send the goal.
            RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
            count_until_client_ -> async_send_goal(goal);
    
        }
    
    private:
        rclcpp_action::Client<CountUntil>::SharedPtr count_until_client_;
        std::shared_ptr<CountUntilGoalHandle> goal_handle_;
        
        // Callback to receive the result once the goal is done
        void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
        {
            int reached_number = result.result -> reached_number;
            RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
    
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilClientNode>();
    
        // 呼叫 send_goal，發送目標給 action server
        node->send_goal(10, 0.5);
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

---

### Second: add reject the goal

- Action Server : add the rejected condition!
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    #include <chrono>
    #include <thread>
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using GoalHandleCountUntil = rclcpp_action::ServerGoalHandle<CountUntil>;
    
    class CountUntilServerNode : public rclcpp::Node
    {
    public:

        CountUntilServerNode()
        : Node("count_until_server")
        {
            this->action_server_ = rclcpp_action::create_server<CountUntil>(
                this,
                "count_until",
                std::bind(&CountUntilServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&CountUntilServerNode::handle_cancel, this, std::placeholders::_1),
                std::bind(&CountUntilServerNode::handle_accepted, this, std::placeholders::_1)
            );
    
            RCLCPP_INFO(this->get_logger(), "Action server has been started.");
        }
    
    private:
        rclcpp_action::Server<CountUntil>::SharedPtr action_server_;
        
        // 1. handle_goal
        //    (goal_callback)
        rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
        {
            (void)uuid;
    
            RCLCPP_INFO(this->get_logger(), "Received the goal request: target_number=%ld, period=%f",
                        goal->target_number, goal->period);
    
            if (goal->target_number < 0)
            {
                RCLCPP_WARN(this->get_logger(), "Rejecting the goal ");
                return rclcpp_action::GoalResponse::REJECT;
            }
    
            RCLCPP_INFO(this->get_logger(), "Accepting the goal.");
            return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
    
        // 2. handle_cancel 
        //    (cancel_callback)
        rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Received cancel request.");
            return rclcpp_action::CancelResponse::ACCEPT;
        }
    
        // 3. handle_accepted 
        //   (accepted_callback): server acecpt the goal , then can start to execute the main code.
        void handle_accepted(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            std::thread{std::bind(&CountUntilServerNode::execute_goal, this, goal_handle)}.detach();
        }
    
        // main function.
        void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Executing the goal.");
             
            // Get request from goal
            int target_number = goal_handle->get_goal()->target_number;
            double period = goal_handle->get_goal()->period;
    
            // Execute the action
            int counter = 0;
            rclcpp::Rate loop_rate(1.0 / period);
            for (int i = 0; i < target_number; i++) {
                counter++;
                RCLCPP_INFO(this->get_logger(), "%d", counter);
                loop_rate.sleep();
            }
    
            // Set final state and return result
            auto result = std::make_shared<CountUntil::Result>();
            result->reached_number = counter;
            goal_handle->succeed(result);
    
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilServerNode>();
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

```cpp
rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
{
	...

    if (goal->target_number < 0)
    {
        RCLCPP_WARN(this->get_logger(), "Rejecting the goal ");
        return rclcpp_action::GoalResponse::REJECT;
    }
   ...
}
```

- Action Client: 新增`goal_response_callback` (focus on the yellow part.)
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using CountUntilGoalHandle = rclcpp_action::ClientGoalHandle<CountUntil>;
    
    class CountUntilClientNode : public rclcpp::Node
    {
    public:
        CountUntilClientNode() : Node("count_until_client")
        {
            count_until_client_ = rclcpp_action::create_client<CountUntil>(this, "count_until");
            RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
        }
    
        // Move the send_goal function to public so that it can be called from the main function.
        void send_goal(int64_t target_number, double period)
        {
            // Wait for the goal.
            count_until_client_ -> wait_for_action_server();
            RCLCPP_INFO(this->get_logger(), "Action server is available.");
    
            // Create a goal.
            auto goal = CountUntil::Goal();
            goal.target_number = target_number;
            goal.period = period;
    
            // Add callbacks
            auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
            options.result_callback = std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
            options.goal_response_callback = std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
    
            // Send the goal.
            RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
            count_until_client_ -> async_send_goal(goal, options);
    
        }
    
    private:
        rclcpp_action::Client<CountUntil>::SharedPtr count_until_client_;
        std::shared_ptr<CountUntilGoalHandle> goal_handle_;
    
        // Callback to know if the goal was accepted or rejected
        void goal_response_callback(const CountUntilGoalHandle::SharedPtr &goal_handle)
        {
            if (!goal_handle) {
                RCLCPP_INFO(this->get_logger(), "Goal got rejected");
            }
            else {
                RCLCPP_INFO(this->get_logger(), "Goal got accepted");
            }
        }
    
        // Callback to receive the result once the goal is done
        void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
        {
            int reached_number = result.result -> reached_number;
            RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
    
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilClientNode>();
    
        // 呼叫 send_goal，發送目標給 action server
        node->send_goal(10, 0.5);
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

```cpp
void send_goal(int64_t target_number, double period)
{
	  ...
    // callbacks Register
    auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
    options.result_callback = 
        std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
    options.goal_response_callback = 
        std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
	...
}

void goal_response_callback(const CountUntilGoalHandle::SharedPtr &goal_handle)
{
    if (!goal_handle) {
        RCLCPP_INFO(this->get_logger(), "Goal got rejected");
    }
    else {
        RCLCPP_INFO(this->get_logger(), "Goal got accepted");
    }
}
```

---

### Third: `Succeeded` and `Aborted` status

- goal state machine (goal狀態機)
    
    ```mermaid
    stateDiagram-v2
        [*] --> ACCEPTED: send_goal
        ACCEPTED --> EXECUTING: execute
        ACCEPTED --> CANCELING: cancel_goal
        EXECUTING --> CANCELING: cancel_goal
        EXECUTING --> SUCCEEDED: succeed
        EXECUTING --> ABORTED: abort
        CANCELING --> CANCELED: canceled
        CANCELING --> SUCCEEDED: succeed
        CANCELING --> ABORTED: abort
    ```

    參考：[ROS 2 Design：Actions](https://design.ros2.org/articles/actions.html)
    
- Action Client: 新增`goal_result_callback`的狀態
    
    ```cpp
     #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using CountUntilGoalHandle = rclcpp_action::ClientGoalHandle<CountUntil>;
    
    class CountUntilClientNode : public rclcpp::Node
    {
    public:
        CountUntilClientNode() : Node("count_until_client")
        {
            count_until_client_ = rclcpp_action::create_client<CountUntil>(this, "count_until");
            RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
        }
    
        // Move the send_goal function to public so that it can be called from the main function.
        void send_goal(int64_t target_number, double period)
        {
            // Wait for the goal.
            count_until_client_ -> wait_for_action_server();
            RCLCPP_INFO(this->get_logger(), "Action server is available.");
    
            // Create a goal.
            auto goal = CountUntil::Goal();
            goal.target_number = target_number;
            goal.period = period;
    
            // Add callbacks
            auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
            options.result_callback = std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
            options.goal_response_callback = std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
    
            // Send the goal.
            RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
            count_until_client_ -> async_send_goal(goal, options);
    
        }
    
    private:
        rclcpp_action::Client<CountUntil>::SharedPtr count_until_client_;
        std::shared_ptr<CountUntilGoalHandle> goal_handle_;
    
        // Callback to know if the goal was accepted or rejected
        void goal_response_callback(const CountUntilGoalHandle::SharedPtr &goal_handle)
        {
            if (!goal_handle) {
                RCLCPP_INFO(this->get_logger(), "Goal got rejected");
            }
            else {
                RCLCPP_INFO(this->get_logger(), "Goal got accepted");
            }
        }
    
        // Callback to receive the result once the goal is done
        void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
        {
            auto status = result.code;
            if(status == rclcpp_action::ResultCode::SUCCEEDED){
                RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
    
            }else if(status == rclcpp_action::ResultCode::ABORTED){
                RCLCPP_INFO(this->get_logger(), "ABORTED");
                
            }
            int reached_number = result.result -> reached_number;
            RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilClientNode>();
    
        // 呼叫 send_goal，發送目標給 action server
        node->send_goal(10, 0.5);
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

```cpp
auto status = result.code;
if(status == rclcpp_action::ResultCode::SUCCEEDED){
    RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
}else if(status == rclcpp_action::ResultCode::ABORTED){
    RCLCPP_INFO(this->get_logger(), "ABORTED");
}
```

---

### Fourth: Feedback the process during executing (in Server).

- Action Server: `在執行期間傳送目前的進度。`(feedback)
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    #include <chrono>
    #include <thread>
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using GoalHandleCountUntil = rclcpp_action::ServerGoalHandle<CountUntil>;
    
    class CountUntilServerNode : public rclcpp::Node
    {
    public:

        CountUntilServerNode()
        : Node("count_until_server")
        {
            this->action_server_ = rclcpp_action::create_server<CountUntil>(
                this,
                "count_until",
                std::bind(&CountUntilServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&CountUntilServerNode::handle_cancel, this, std::placeholders::_1),
                std::bind(&CountUntilServerNode::handle_accepted, this, std::placeholders::_1)
            );
    
            RCLCPP_INFO(this->get_logger(), "Action server has been started.");
        }
    
    private:
        rclcpp_action::Server<CountUntil>::SharedPtr action_server_;
        
        // 1. handle_goal
        //    (goal_callback)
        rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
        {
            (void)uuid;
    
            RCLCPP_INFO(this->get_logger(), "Received the goal request: target_number=%ld, period=%f",
                        goal->target_number, goal->period);
    
            if (goal->target_number < 0)
            {
                RCLCPP_WARN(this->get_logger(), "Rejecting the goal ");
                return rclcpp_action::GoalResponse::REJECT;
            }
    
            RCLCPP_INFO(this->get_logger(), "Accepting the goal.");
            return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
    
        // 2. handle_cancel 
        //    (cancel_callback)
        rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Received cancel request.");
            return rclcpp_action::CancelResponse::ACCEPT;
        }
    
        // 3. handle_accepted 
        //   (accepted_callback): server acecpt the goal , then can start to execute the main code.
        void handle_accepted(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            std::thread{std::bind(&CountUntilServerNode::execute_goal, this, goal_handle)}.detach();
        }
    
        // main function.
        void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Executing the goal.");
             
            // Get request from goal
            int target_number = goal_handle->get_goal()->target_number;
            double period = goal_handle->get_goal()->period;
    
            // Execute the action
            int counter = 0;
            auto feedback = std::make_shared<CountUntil::Feedback>();
            rclcpp::Rate loop_rate(1.0 / period);
            std::this_thread::sleep_for(std::chrono::milliseconds(50));
            for (int i = 0; i < target_number; i++) {
                counter++;
                RCLCPP_INFO(this->get_logger(), "%d", counter);
                feedback->current_number = counter;
                goal_handle->publish_feedback(feedback);
                loop_rate.sleep();
            }
    
            // Set final state and return result
            auto result = std::make_shared<CountUntil::Result>();
            result->reached_number = counter;
            goal_handle->succeed(result);
    
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilServerNode>();
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

```cpp
// main function.
void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
{
    ...

    // Execute the action
    int counter = 0;
    auto feedback = std::make_shared<CountUntil::Feedback>();
    rclcpp::Rate loop_rate(1.0 / period);
    for (int i = 0; i < target_number; i++) {
        counter++;
        RCLCPP_INFO(this->get_logger(), "%d", counter);
        feedback->current_number = counter;
        goal_handle->publish_feedback(feedback);
        loop_rate.sleep();
    }
	...
}
```

- Action Client: `記得訂閱!`
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using CountUntilGoalHandle = rclcpp_action::ClientGoalHandle<CountUntil>;
    
    class CountUntilClientNode : public rclcpp::Node
    {
    public:
        CountUntilClientNode() : Node("count_until_client")
        {
            count_until_client_ = rclcpp_action::create_client<CountUntil>(this, "count_until");
            RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
        }
    
        // Move the send_goal function to public so that it can be called from the main function.
        void send_goal(int64_t target_number, double period)
        {
            // Wait for the goal.
            count_until_client_ -> wait_for_action_server();
            RCLCPP_INFO(this->get_logger(), "Action server is available.");
    
            // Create a goal.
            auto goal = CountUntil::Goal();
            goal.target_number = target_number;
            goal.period = period;
    
            // callbacks Register
            auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
            options.result_callback = 
                std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
            options.goal_response_callback = 
                std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
            options.feedback_callback = 
                std::bind(&CountUntilClientNode::goal_feedback_callback, this, std::placeholders::_1 , std::placeholders::_2);
            
            // Send the goal.
            RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
            count_until_client_ -> async_send_goal(goal, options);
    
        }
    
    private:
        rclcpp_action::Client<CountUntil>::SharedPtr count_until_client_;
        std::shared_ptr<CountUntilGoalHandle> goal_handle_;
    
        // Callback to know if the goal was accepted or rejected
        void goal_response_callback(const CountUntilGoalHandle::SharedPtr &goal_handle)
        {
            if (!goal_handle) {
                RCLCPP_INFO(this->get_logger(), "Goal got rejected");
            }
            else {
                RCLCPP_INFO(this->get_logger(), "Goal got accepted");
            }
        }
    
        // Callback to receive the result once the goal is done
        void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
        {
            auto status = result.code;
            if(status == rclcpp_action::ResultCode::SUCCEEDED){
                RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
    
            }else if(status == rclcpp_action::ResultCode::ABORTED){
                RCLCPP_INFO(this->get_logger(), "ABORTED");
    
            }
            int reached_number = result.result -> reached_number;
            RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
    
        }
        // Feedback
        // Callback to receive feedback during goal execution
        void goal_feedback_callback(const CountUntilGoalHandle::SharedPtr &goal_handle,
                                    const std::shared_ptr<const CountUntil::Feedback> feedback)
        {
            (void)goal_handle;
            int number = feedback->current_number;
            RCLCPP_INFO(this->get_logger(), "Got feedback: %d", number);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilClientNode>();
    
        // 呼叫 send_goal，發送目標給 action server
        node->send_goal(10, 0.5);
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

```cpp
void send_goal(int64_t target_number, double period)
{
	  ...
    // callbacks Register
    auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
    options.result_callback = 
        std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
    options.goal_response_callback = 
        std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
    options.feedback_callback = 
        std::bind(&CountUntilClientNode::goal_feedback_callback, this, std::placeholders::_1 , std::placeholders::_2);    
	...
}

// Feedback
void goal_feedback_callback(const CountUntilGoalHandle::SharedPtr &goal_handle,
                            const std::shared_ptr<const CountUntil::Feedback> feedback)
{
    (void)goal_handle;
    int number = feedback->current_number;
    RCLCPP_INFO(this->get_logger(), "Got feedback: %d", number);
}
```

---

### Fifth: Cancel the goal.

- Action Server:
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    #include <chrono>
    #include <thread>
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using GoalHandleCountUntil = rclcpp_action::ServerGoalHandle<CountUntil>;
    
    class CountUntilServerNode : public rclcpp::Node
    {
    public:
        CountUntilServerNode()
        : Node("count_until_server")
        {      
            cb_group_ = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
            this->action_server_ = rclcpp_action::create_server<CountUntil>(
                this,
                "count_until",
                std::bind(&CountUntilServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&CountUntilServerNode::handle_cancel, this, std::placeholders::_1),
                std::bind(&CountUntilServerNode::handle_accepted, this, std::placeholders::_1),
                rcl_action_server_get_default_options(),
                cb_group_
            );
    
            RCLCPP_INFO(this->get_logger(), "Action server has been started.");
        }
    
    private:
        rclcpp_action::Server<CountUntil>::SharedPtr action_server_;
        rclcpp::CallbackGroup::SharedPtr cb_group_;

        // 1. handle_goal
        //    (goal_callback)
        rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
        {
            (void)uuid;
    
            RCLCPP_INFO(this->get_logger(), "Received the goal request: target_number=%ld, period=%f",
                        goal->target_number, goal->period);
    
            if (goal->target_number < 0)
            {
                RCLCPP_WARN(this->get_logger(), "Rejecting the goal ");
                return rclcpp_action::GoalResponse::REJECT;
            }
    
            RCLCPP_INFO(this->get_logger(), "Accepting the goal.");
            return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
    
        // 2. handle_cancel 
        //    (cancel_callback)
        rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Received cancel request.");
            return rclcpp_action::CancelResponse::ACCEPT;
        }
    
        // 3. handle_accepted 
        //   (accepted_callback): server acecpt the goal , then can start to execute the main code.
        void handle_accepted(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            std::thread{std::bind(&CountUntilServerNode::execute_goal, this, goal_handle)}.detach();
        }
    
        // main function.
        void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Executing the goal.");
             
            // Get request from goal
            int target_number = goal_handle->get_goal()->target_number;
            double period = goal_handle->get_goal()->period;
    
            // Execute the action
            int counter = 0;
            rclcpp::Rate loop_rate(1.0 / period);
            std::this_thread::sleep_for(std::chrono::milliseconds(50));
    
            auto feedback = std::make_shared<CountUntil::Feedback>();
            auto result = std::make_shared<CountUntil::Result>(); // 只宣告一次
    
            for (int i = 0; i < target_number; i++) {
                if (goal_handle->is_canceling()) {
                    result->reached_number = counter;
                    goal_handle->canceled(result);
                    return;
                }
                counter++;
                RCLCPP_INFO(this->get_logger(), "%d", counter);
                feedback->current_number = counter;
                goal_handle->publish_feedback(feedback);
                loop_rate.sleep();
            }
    
            // Set final state and return result
            result->reached_number = counter; // 直接使用先前宣告的 result
            goal_handle->succeed(result);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilServerNode>();
        rclcpp::executors::MultiThreadedExecutor executor;
        executor.add_node(node);
        executor.spin();
        // rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
1. `在執行期間，判斷是否為cancel狀態。`
    
    ```cpp
    rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleCountUntil> goal_handle)
    {
      RCLCPP_INFO(this->get_logger(), "Received cancel request.");
      return rclcpp_action::CancelResponse::ACCEPT;
    }
    // main function.
    void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
    {
        ...
        auto result = std::make_shared<CountUntil::Result>();
    
        for (int i = 0; i < target_number; i++) {
            if (goal_handle->is_canceling()) {
                result->reached_number = counter;
                goal_handle->canceled(result);
                return;
            }
            counter++;
            RCLCPP_INFO(this->get_logger(), "%d", counter);
            feedback->current_number = counter;
            goal_handle->publish_feedback(feedback);
            loop_rate.sleep();
        }
    		...
    
    }
    ```
    
2. 將`handle_goal` `handle_cancel`與 `handle_accepted`獨立成三個線程。
    - 使用回調群組 (`Reentrant`) + `MultiThreadedExecutor`
        
        ⇒ 讓每個回調執行在線程池中的不同執行緒。(ROS2推薦的寫法)
        
        ```cpp
        class CountUntilServerNode : public rclcpp::Node
        {
        public:
            CountUntilServerNode()
            : Node("count_until_server")
            {      
                cb_group_ = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
                this->action_server_ = rclcpp_action::create_server<CountUntil>(
                    this,
                    "count_until",
                    std::bind(&CountUntilServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                    std::bind(&CountUntilServerNode::handle_cancel, this, std::placeholders::_1),
                    std::bind(&CountUntilServerNode::handle_accepted, this, std::placeholders::_1),
                    rcl_action_server_get_default_options(),
                    cb_group_
                );
            }
        
        private:
            rclcpp::CallbackGroup::SharedPtr cb_group_;
            ...
         }
        int main(int argc, char **argv)
        {
            rclcpp::init(argc, argv);
            auto node = std::make_shared<CountUntilServerNode>();
            rclcpp::executors::MultiThreadedExecutor executor;
            executor.add_node(node);
            executor.spin();
            // rclcpp::spin(node);
            rclcpp::shutdown();
            return 0;
        }
        ```
        
- Action Client:
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using CountUntilGoalHandle = rclcpp_action::ClientGoalHandle<CountUntil>;
    
    class CountUntilClientNode : public rclcpp::Node
    {
    public:
        CountUntilClientNode() : Node("count_until_client")
        {
            count_until_client_ = rclcpp_action::create_client<CountUntil>(this, "count_until");
            RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
        }
    
        // Move the send_goal function to public so that it can be called from the main function.
        void send_goal(int64_t target_number, double period)
        {
            // Wait for the goal.
            count_until_client_ -> wait_for_action_server();
            RCLCPP_INFO(this->get_logger(), "Action server is available.");
    
            // Create a goal.
            auto goal = CountUntil::Goal();
            goal.target_number = target_number;
            goal.period = period;
    
            // callbacks Register
            auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
            options.result_callback = 
                std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
            options.goal_response_callback = 
                std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
            options.feedback_callback = 
                std::bind(&CountUntilClientNode::goal_feedback_callback, this, std::placeholders::_1 , std::placeholders::_2);
            
            // Send the goal.
            RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
            count_until_client_ -> async_send_goal(goal, options);
            
            cancel_timer_ = this->create_wall_timer(
                std::chrono::seconds(2),
                std::bind(&CountUntilClientNode::timer_callback, this));
    
        }
    
    private:
        rclcpp_action::Client<CountUntil>::SharedPtr count_until_client_;
        rclcpp::TimerBase::SharedPtr cancel_timer_;
        std::shared_ptr<CountUntilGoalHandle> goal_handle_;
    
        // Cancel timer
        void timer_callback()
        {
            RCLCPP_INFO(this->get_logger(), "Cancel the goal!");
            count_until_client_ -> async_cancel_goal(goal_handle_);
            cancel_timer_ -> cancel();
        }
    
        // Callback to know if the goal was accepted or rejected
        void goal_response_callback(const CountUntilGoalHandle::SharedPtr &goal_handle)
        {
            if (!goal_handle) {
                RCLCPP_INFO(this->get_logger(), "Goal got rejected");
            }
            else {
                this -> goal_handle_ = goal_handle;
    
                RCLCPP_INFO(this->get_logger(), "Goal got accepted");
            }
        }
    
        // Callback to receive the result once the goal is done
        void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
        {
            auto status = result.code;
            if(status == rclcpp_action::ResultCode::SUCCEEDED){
                RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
    
            }else if(status == rclcpp_action::ResultCode::ABORTED){
                RCLCPP_INFO(this->get_logger(), "ABORTED");
    
            }
            else if (status == rclcpp_action::ResultCode::CANCELED) {
                RCLCPP_WARN(this->get_logger(), "Canceled");
            }
    
            int reached_number = result.result -> reached_number;
            RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
    
        }
        // Feedback
        // Callback to receive feedback during goal execution
        void goal_feedback_callback(const CountUntilGoalHandle::SharedPtr &goal_handle,
                                    const std::shared_ptr<const CountUntil::Feedback> feedback)
        {
            (void)goal_handle;
            int number = feedback->current_number;
            RCLCPP_INFO(this->get_logger(), "Got feedback: %d", number);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilClientNode>();
    
        // 呼叫 send_goal，發送目標給 action server
        node->send_goal(10, 0.5);
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
1. `goal_result_callback`內的判斷狀態
    
    ```cpp
    void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
    {
        auto status = result.code;
        if(status == rclcpp_action::ResultCode::SUCCEEDED){
            RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
    
        }else if(status == rclcpp_action::ResultCode::ABORTED){
            RCLCPP_INFO(this->get_logger(), "ABORTED");
    
        }
        else if (status == rclcpp_action::ResultCode::CANCELED) {
            RCLCPP_WARN(this->get_logger(), "Canceled");
        }
    
        int reached_number = result.result -> reached_number;
        RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
    
    }
    ```
    
2. cancel條件: 每兩秒cancel the goal，使用計時器timer配合。
    
    ```cpp
    class CountUntilClientNode : public rclcpp::Node
    {
    public:
    	...
    	void send_goal(int64_t target_number, double period)
    	{
    	    ...
    	    // Send the goal.
    	    RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
    	    count_until_client_ -> async_send_goal(goal, options);
    	    
    	    timer_ = this->create_wall_timer(
    	        std::chrono::seconds(2), //每兩秒
    	        std::bind(&CountUntilClientNode::timer_callback, this));
    	}
    
    private:
    	rclcpp::TimerBase::SharedPtr cancel_timer_;
    	std::shared_ptr<CountUntilGoalHandle> goal_handle_;
    	// Cancel timer
      void timer_callback()
      {
          RCLCPP_INFO(this->get_logger(), "Cancel the goal!");
          count_until_client_ -> async_cancel_goal(goal_handle_);
          cancel_timer_ -> cancel();
      }
      
     ...
     void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
    {
        auto status = result.code;
        if(status == rclcpp_action::ResultCode::SUCCEEDED){
            RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
    
        }else if(status == rclcpp_action::ResultCode::ABORTED){
            RCLCPP_INFO(this->get_logger(), "ABORTED");
    
        }
        else if (status == rclcpp_action::ResultCode::CANCELED) {
            RCLCPP_WARN(this->get_logger(), "Canceled");
        }
    
        int reached_number = result.result -> reached_number;
        RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
    
    }
    ```

---

## Sixth: Goal Policy

### 1.  Multiple goals in parallel

- Action Server
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    #include <chrono>
    #include <thread>
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using GoalHandleCountUntil = rclcpp_action::ServerGoalHandle<CountUntil>;
    
    class CountUntilServerNode : public rclcpp::Node
    {
    public:
        CountUntilServerNode()
        : Node("count_until_server")
        {      
            cb_group_ = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
            this->action_server_ = rclcpp_action::create_server<CountUntil>(
                this,
                "count_until",
                std::bind(&CountUntilServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&CountUntilServerNode::handle_cancel, this, std::placeholders::_1),
                std::bind(&CountUntilServerNode::handle_accepted, this, std::placeholders::_1),
                rcl_action_server_get_default_options(),
                cb_group_
            );
    
            RCLCPP_INFO(this->get_logger(), "Action server has been started.");
        }
    
    private:
        rclcpp_action::Server<CountUntil>::SharedPtr action_server_;
        rclcpp::CallbackGroup::SharedPtr cb_group_;

        // 1. handle_goal
        //    (goal_callback)
        rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
        {
            (void)uuid;
    
            RCLCPP_INFO(this->get_logger(), "Received the goal request: target_number=%ld, period=%f",
                        goal->target_number, goal->period);
    
            if (goal->target_number < 0)
            {
                RCLCPP_WARN(this->get_logger(), "Rejecting the goal ");
                return rclcpp_action::GoalResponse::REJECT;
            }
    
            RCLCPP_INFO(this->get_logger(), "Accepting the goal.");
            return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
    
        // 2. handle_cancel 
        //    (cancel_callback)
        rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Received cancel request.");
            return rclcpp_action::CancelResponse::ACCEPT;
        }
    
        // 3. handle_accepted 
        //   (accepted_callback): server acecpt the goal , then can start to execute the main code.
        void handle_accepted(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            std::thread{std::bind(&CountUntilServerNode::execute_goal, this, goal_handle)}.detach();
        }
    
        // main function.
        void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Executing the goal.");
             
            // Get request from goal
            int target_number = goal_handle->get_goal()->target_number;
            double period = goal_handle->get_goal()->period;
    
            // Execute the action
            int counter = 0;
            rclcpp::Rate loop_rate(1.0 / period);
            std::this_thread::sleep_for(std::chrono::milliseconds(50));
    
            auto feedback = std::make_shared<CountUntil::Feedback>();
            auto result = std::make_shared<CountUntil::Result>(); // 只宣告一次
    
            for (int i = 0; i < target_number; i++) {
                if (goal_handle->is_canceling()) {
                    result->reached_number = counter;
                    goal_handle->canceled(result);
                    return;
                }
                counter++;
                RCLCPP_INFO(this->get_logger(), "%d", counter);
                feedback->current_number = counter;
                goal_handle->publish_feedback(feedback);
                loop_rate.sleep();
            }
    
            // Set final state and return result
            result->reached_number = counter; // 直接使用先前宣告的 result
            goal_handle->succeed(result);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilServerNode>();
        rclcpp::executors::MultiThreadedExecutor executor;
        executor.add_node(node);
        executor.spin();
        // rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
- Action Client
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using CountUntilGoalHandle = rclcpp_action::ClientGoalHandle<CountUntil>;
    
    class CountUntilClientNode : public rclcpp::Node
    {
    public:
        CountUntilClientNode() : Node("count_until_client")
        {
            count_until_client_ = rclcpp_action::create_client<CountUntil>(this, "count_until");
            RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
        }
    
        // Move the send_goal function to public so that it can be called from the main function.
        void send_goal(int64_t target_number, double period)
        {
            // Wait for the goal.
            count_until_client_ -> wait_for_action_server();
            RCLCPP_INFO(this->get_logger(), "Action server is available.");
    
            // Create a goal.
            auto goal = CountUntil::Goal();
            goal.target_number = target_number;
            goal.period = period;
    
            // callbacks Register
            auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
            options.result_callback = 
                std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
            options.goal_response_callback = 
                std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
            options.feedback_callback = 
                std::bind(&CountUntilClientNode::goal_feedback_callback, this, std::placeholders::_1 , std::placeholders::_2);
            
            // Send the goal.
            RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
            count_until_client_ -> async_send_goal(goal, options);
            
            // cancel_timer_ = this->create_wall_timer(
            //     std::chrono::seconds(2),
            //     std::bind(&CountUntilClientNode::timer_callback, this));
    
        }
    
    private:
        rclcpp_action::Client<CountUntil>::SharedPtr count_until_client_;
        rclcpp::TimerBase::SharedPtr cancel_timer_;
        std::shared_ptr<CountUntilGoalHandle> goal_handle_;
    
        // Cancel timer
        void timer_callback()
        {
            RCLCPP_INFO(this->get_logger(), "Cancel the goal!");
            count_until_client_ -> async_cancel_goal(goal_handle_);
            cancel_timer_ -> cancel();
        }
    
        // Callback to know if the goal was accepted or rejected
        void goal_response_callback(const CountUntilGoalHandle::SharedPtr &goal_handle)
        {
            if (!goal_handle) {
                RCLCPP_INFO(this->get_logger(), "Goal got rejected");
            }
            else {
                this -> goal_handle_ = goal_handle;
    
                RCLCPP_INFO(this->get_logger(), "Goal got accepted");
            }
        }
    
        // Callback to receive the result once the goal is done
        void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
        {
            auto status = result.code;
            if(status == rclcpp_action::ResultCode::SUCCEEDED){
                RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
    
            }else if(status == rclcpp_action::ResultCode::ABORTED){
                RCLCPP_INFO(this->get_logger(), "ABORTED");
    
            }
            else if (status == rclcpp_action::ResultCode::CANCELED) {
                RCLCPP_WARN(this->get_logger(), "Canceled");
            }
    
            int reached_number = result.result -> reached_number;
            RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
    
        }
        // Feedback
        // Callback to receive feedback during goal execution
        void goal_feedback_callback(const CountUntilGoalHandle::SharedPtr &goal_handle,
                                    const std::shared_ptr<const CountUntil::Feedback> feedback)
        {
            (void)goal_handle;
            int number = feedback->current_number;
            RCLCPP_INFO(this->get_logger(), "Got feedback: %d", number);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilClientNode>();
    
        // 呼叫 send_goal，發送目標給 action server
        node->send_goal(10, 0.5);
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

---

### 2. Refuse new goal if current goal is active.(舊>新)

- Action Server
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    #include <chrono>
    #include <thread>
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using GoalHandleCountUntil = rclcpp_action::ServerGoalHandle<CountUntil>;
    
    class CountUntilServerNode : public rclcpp::Node
    {
    public:
        CountUntilServerNode()
        : Node("count_until_server")
        {      
            cb_group_ = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
            this->action_server_ = rclcpp_action::create_server<CountUntil>(
                this,
                "count_until",
                std::bind(&CountUntilServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&CountUntilServerNode::handle_cancel, this, std::placeholders::_1),
                std::bind(&CountUntilServerNode::handle_accepted, this, std::placeholders::_1),
                rcl_action_server_get_default_options(),
                cb_group_
            );
    
            RCLCPP_INFO(this->get_logger(), "Action server has been started.");
        }
    
    private:
        rclcpp_action::Server<CountUntil>::SharedPtr action_server_;
        rclcpp::CallbackGroup::SharedPtr cb_group_;
        std::shared_ptr<GoalHandleCountUntil> goal_handle_;
        std::mutex mutex_;

        // 1. handle_goal
        //    (goal_callback)
        rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
        {
            (void)uuid;
    
            {   
                std::lock_guard<std::mutex> lock(mutex_);
    
                if (goal_handle_) {
                    if (goal_handle_->is_active()) {
                        RCLCPP_INFO(this->get_logger(), "A goal is still active, reject new goal.");
                        return rclcpp_action::GoalResponse::REJECT;
    
                    }else {
                        RCLCPP_INFO(this->get_logger(), "The goal is not active.");
                    }
                }
            }

            RCLCPP_INFO(this->get_logger(), "Received the goal request: target_number=%ld, period=%f",
                        goal->target_number, goal->period);
    
            if (goal->target_number < 0) // reject condition
            {
                RCLCPP_WARN(this->get_logger(), "Rejecting the goal ");
                return rclcpp_action::GoalResponse::REJECT;
            }
    
            RCLCPP_INFO(this->get_logger(), "Accepting the goal.");
            return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
    
        // 2. handle_cancel 
        //    (cancel_callback)
        rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Received cancel request.");
            return rclcpp_action::CancelResponse::ACCEPT;
        }
    
        // 3. handle_accepted 
        //   (accepted_callback): server acecpt the goal , then can start to execute the main code.
        void handle_accepted(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            std::thread{std::bind(&CountUntilServerNode::execute_goal, this, goal_handle)}.detach();
        }
    
        // main function.
        void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            {   
                std::lock_guard<std::mutex> lock(mutex_);
    
                this->goal_handle_ = goal_handle;  //goal_handle_ pointer be used !
            }

            RCLCPP_INFO(this->get_logger(), "Executing the goal.");
             
            // Get request from goal
            int target_number = goal_handle->get_goal()->target_number;
            double period = goal_handle->get_goal()->period;
    
            // Execute the action
            int counter = 0;
            rclcpp::Rate loop_rate(1.0 / period);
            std::this_thread::sleep_for(std::chrono::milliseconds(50));
    
            auto feedback = std::make_shared<CountUntil::Feedback>();
            auto result = std::make_shared<CountUntil::Result>(); // 只宣告一次
    
            for (int i = 0; i < target_number; i++) {
                if (goal_handle->is_canceling()) {
                    result->reached_number = counter;
                    goal_handle->canceled(result);
                    return;
                }
                counter++;
                RCLCPP_INFO(this->get_logger(), "%d", counter);
                feedback->current_number = counter;
                goal_handle->publish_feedback(feedback);
                loop_rate.sleep();
            }
    
            // Set final state and return result
            result->reached_number = counter; // 直接使用先前宣告的 result
            goal_handle->succeed(result);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilServerNode>();
        rclcpp::executors::MultiThreadedExecutor executor;
        executor.add_node(node);
        executor.spin();
        // rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
1. 使用共享指標 `goal_handle_` ，判斷目前是否有goal正在執行。
    
    ```cpp
    class CountUntilServerNode : public rclcpp::Node
    {
    private:
    	std::shared_ptr<GoalHandleCountUntil> goal_handle_;
    	rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
      {
          (void)uuid;
    
          if (goal_handle_) {
              if (goal_handle_->is_active()) {
                  RCLCPP_INFO(this->get_logger(), "A goal is still active, reject new goal.");
                  return rclcpp_action::GoalResponse::REJECT;
              } 
          }
        ...
      }
    
    	void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
      {
          this -> goal_handle_ = goal_handle; //goal_handle_ pointer be used !
          ...
      } 
    }
    //觀念: this -> goal_handle_ = goal_handle: 表示'goal_handle_ 被賦值'，從而可以用來進行後續的判斷
    ```
    
2. 使用mutex，**加鎖保護 `goal_handle_`**，確保不會發生資料競爭(Race Condition)。
    - 不讓`goal_handle_`有機會同時執行!
    
    ```cpp
    std::mutex mutex_;
    
    // 1.
    rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
    {
      (void)uuid;
    
    	  {   
    	      std::lock_guard<std::mutex> lock(mutex_);
    	
    	      if (goal_handle_) {
    	          if (goal_handle_->is_active()) {
    	              RCLCPP_INFO(this->get_logger(), "A goal is still active, reject new goal.");
    	              return rclcpp_action::GoalResponse::REJECT;
    	          }else {
    	              RCLCPP_INFO(this->get_logger(), "The goal is not active.");
    	          }
    	      
    	  }
    	  ...
    }
    
    // 2. 
    void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
    {
      {   
          std::lock_guard<std::mutex> lock(mutex_);
          this->goal_handle_ = goal_handle;  //goal_handle_ pointer be used !
      }
      ...
    }
    ```
    
- Action client (沒動)
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using CountUntilGoalHandle = rclcpp_action::ClientGoalHandle<CountUntil>;
    
    class CountUntilClientNode : public rclcpp::Node
    {
    public:
        CountUntilClientNode() : Node("count_until_client")
        {
            count_until_client_ = rclcpp_action::create_client<CountUntil>(this, "count_until");
            RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
        }
    
        // Move the send_goal function to public so that it can be called from the main function.
        void send_goal(int64_t target_number, double period)
        {
            // Wait for the goal.
            count_until_client_ -> wait_for_action_server();
            RCLCPP_INFO(this->get_logger(), "Action server is available.");
    
            // Create a goal.
            auto goal = CountUntil::Goal();
            goal.target_number = target_number;
            goal.period = period;
    
            // callbacks Register
            auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
            options.result_callback = 
                std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
            options.goal_response_callback = 
                std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
            options.feedback_callback = 
                std::bind(&CountUntilClientNode::goal_feedback_callback, this, std::placeholders::_1 , std::placeholders::_2);
            
            // Send the goal.
            RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
            count_until_client_ -> async_send_goal(goal, options);
            
            // cancel_timer_ = this->create_wall_timer(
            //     std::chrono::seconds(2),
            //     std::bind(&CountUntilClientNode::timer_callback, this));
    
        }
    
    private:
        rclcpp_action::Client<CountUntil>::SharedPtr count_until_client_;
        rclcpp::TimerBase::SharedPtr cancel_timer_;
        std::shared_ptr<CountUntilGoalHandle> goal_handle_;
    
        // Cancel timer
        void timer_callback()
        {
            RCLCPP_INFO(this->get_logger(), "Cancel the goal!");
            count_until_client_ -> async_cancel_goal(goal_handle_);
            cancel_timer_ -> cancel();
        }
    
        // Callback to know if the goal was accepted or rejected
        void goal_response_callback(const CountUntilGoalHandle::SharedPtr &goal_handle)
        {
            if (!goal_handle) {
                RCLCPP_INFO(this->get_logger(), "Goal got rejected");
            }
            else {
                this -> goal_handle_ = goal_handle;
    
                RCLCPP_INFO(this->get_logger(), "Goal got accepted");
            }
        }
    
        // Callback to receive the result once the goal is done
        void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
        {
            auto status = result.code;
            if(status == rclcpp_action::ResultCode::SUCCEEDED){
                RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
    
            }else if(status == rclcpp_action::ResultCode::ABORTED){
                RCLCPP_INFO(this->get_logger(), "ABORTED");
    
            }
            else if (status == rclcpp_action::ResultCode::CANCELED) {
                RCLCPP_WARN(this->get_logger(), "Canceled");
            }
    
            int reached_number = result.result -> reached_number;
            RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
    
        }
        // Feedback
        // Callback to receive feedback during goal execution
        void goal_feedback_callback(const CountUntilGoalHandle::SharedPtr &goal_handle,
                                    const std::shared_ptr<const CountUntil::Feedback> feedback)
        {
            (void)goal_handle;
            int number = feedback->current_number;
            RCLCPP_INFO(this->get_logger(), "Got feedback: %d", number);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilClientNode>();
    
        // 呼叫 send_goal，發送目標給 action server
        node->send_goal(10, 0.8);
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

### 3. Preempt current goal if new goal received. (新>舊)

- Action Server
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/count_until.hpp"
    #include <chrono>
    #include <thread>
    
    using CountUntil = my_robot_interfaces::action::CountUntil;
    using GoalHandleCountUntil = rclcpp_action::ServerGoalHandle<CountUntil>;
    
    class CountUntilServerNode : public rclcpp::Node
    {
    public:
        CountUntilServerNode()
        : Node("count_until_server")
        {      
            cb_group_ = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
            this->action_server_ = rclcpp_action::create_server<CountUntil>(
                this,
                "count_until",
                std::bind(&CountUntilServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&CountUntilServerNode::handle_cancel, this, std::placeholders::_1),
                std::bind(&CountUntilServerNode::handle_accepted, this, std::placeholders::_1),
                rcl_action_server_get_default_options(),
                cb_group_
            );
    
            RCLCPP_INFO(this->get_logger(), "Action server has been started.");
        }
    
    private:
        rclcpp_action::Server<CountUntil>::SharedPtr action_server_;
        rclcpp::CallbackGroup::SharedPtr cb_group_;
        std::shared_ptr<GoalHandleCountUntil> goal_handle_;
        std::mutex mutex_;
        rclcpp_action::GoalUUID preempted_goal_id_;

        // 1. handle_goal
        //    (goal_callback)
        rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
        {
            (void)uuid;
           
            RCLCPP_INFO(this->get_logger(), "Received the goal request: target_number=%ld, period=%f",
                        goal->target_number, goal->period);
    
            if (goal->target_number < 0) // reject condition
            {
                RCLCPP_WARN(this->get_logger(), "Rejecting the goal ");
                return rclcpp_action::GoalResponse::REJECT;
            }
    
            {   
                std::lock_guard<std::mutex> lock(mutex_);
    
                // Preempt current goal if new goal received.
                if(goal_handle_){
                    if(goal_handle_ -> is_active()){
                        RCLCPP_INFO(this->get_logger(), "Abort current goal and accept new goal");
                        preempted_goal_id_ = goal_handle_ -> get_goal_id();
                    }
                }
                else{
                    RCLCPP_INFO(this->get_logger(), "Run the first goal!");
                }
            }
    
            RCLCPP_INFO(this->get_logger(), "Accepting the goal.");
            return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
    
        // 2. handle_cancel 
        //    (cancel_callback)
        rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Received cancel request.");
            return rclcpp_action::CancelResponse::ACCEPT;
        }
    
        // 3. handle_accepted 
        //   (accepted_callback): server acecpt the goal , then can start to execute the main code.
        void handle_accepted(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            std::thread{std::bind(&CountUntilServerNode::execute_goal, this, goal_handle)}.detach();
        }
    
        // main function.
        void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
        {
            {   
                std::lock_guard<std::mutex> lock(mutex_);
    
                this->goal_handle_ = goal_handle;  //goal_handle_ pointer be used !
            }

            RCLCPP_INFO(this->get_logger(), "Executing the goal.");
             
            // Get request from goal
            int target_number = goal_handle->get_goal()->target_number;
            double period = goal_handle->get_goal()->period;
    
            // Execute the action
            int counter = 0;
            rclcpp::Rate loop_rate(1.0 / period);
            std::this_thread::sleep_for(std::chrono::milliseconds(50));
    
            auto feedback = std::make_shared<CountUntil::Feedback>();
            auto result = std::make_shared<CountUntil::Result>(); // 只宣告一次
    
            for (int i = 0; i < target_number; i++) {
                {   
                    std::lock_guard<std::mutex> lock(mutex_);
    
                    if (goal_handle->get_goal_id() == preempted_goal_id_) {
                        result->reached_number = counter;
                        goal_handle->abort(result);
                        return;
                    }
                }

                if (goal_handle->is_canceling()) {
                    result->reached_number = counter;
                    goal_handle->canceled(result);
                    return;
                }
                counter++;
                RCLCPP_INFO(this->get_logger(), "%d", counter);
                feedback->current_number = counter;
                goal_handle->publish_feedback(feedback);
                loop_rate.sleep();
            }
    
            // Set final state and return result
            result->reached_number = counter; // 直接使用先前宣告的 result
            goal_handle->succeed(result);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<CountUntilServerNode>();
        rclcpp::executors::MultiThreadedExecutor executor;
        executor.add_node(node);
        executor.spin();
        // rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
1. 判斷`preempted_goal_id_`的有無，來決定是否有新的goal進來。
    - 放在reject condition之後，避免邏輯混亂。
2. The old goal is now in the aborted state.
    
    ```cpp
    rclcpp_action::GoalUUID preempted_goal_id_;
    rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const CountUntil::Goal> goal)
    {
        (void)uuid;
       
        RCLCPP_INFO(this->get_logger(), "Received the goal request: target_number=%ld, period=%f",
                    goal->target_number, goal->period);
    		
    		// reject condition
        if (goal->target_number < 0) 
        {
            RCLCPP_WARN(this->get_logger(), "Rejecting the goal ");
            return rclcpp_action::GoalResponse::REJECT;
        }
    
    		// 1.
        {   
            std::lock_guard<std::mutex> lock(mutex_);
    
            // Preempt current goal if new goal received.
            if(goal_handle_){
                if(goal_handle_ -> is_active()){
                    RCLCPP_INFO(this->get_logger(), "Abort current goal and accept new goal");
                    preempted_goal_id_ = goal_handle_ -> get_goal_id();
                }
            }
            else{ 
                // 第一次執行goal，goal_handle_為false
                // preempted_goal_id_為空。 
                RCLCPP_INFO(this->get_logger(), "Run the first goal!");
            }
        }
    
        RCLCPP_INFO(this->get_logger(), "Accepting the goal.");
        return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
    }
    
      void execute_goal(const std::shared_ptr<GoalHandleCountUntil> goal_handle)
      {
        ...
        for (int i = 0; i < target_number; i++) {
        // 2.
            {   
                std::lock_guard<std::mutex> lock(mutex_);
    
                if (goal_handle->get_goal_id() == preempted_goal_id_) {
                    result->reached_number = counter;
                    goal_handle->abort(result); //old goal into abort status. 
                    return;
                }
            }
            
            if (goal_handle->is_canceling()) {
                result->reached_number = counter;
                goal_handle->canceled(result);
                return;
            }
            counter++;
            RCLCPP_INFO(this->get_logger(), "%d", counter);
            feedback->current_number = counter;
            goal_handle->publish_feedback(feedback);
            loop_rate.sleep();
        }
    
      ...
    }
    ```
    
    - Action client (沒動)
        
        ```cpp
        #include "rclcpp/rclcpp.hpp"
        #include "rclcpp_action/rclcpp_action.hpp"
        #include "my_robot_interfaces/action/count_until.hpp"
        
        using CountUntil = my_robot_interfaces::action::CountUntil;
        using CountUntilGoalHandle = rclcpp_action::ClientGoalHandle<CountUntil>;
        
        class CountUntilClientNode : public rclcpp::Node
        {
        public:
            CountUntilClientNode() : Node("count_until_client")
            {
                count_until_client_ = rclcpp_action::create_client<CountUntil>(this, "count_until");
                RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
            }
        
            // Move the send_goal function to public so that it can be called from the main function.
            void send_goal(int64_t target_number, double period)
            {
                // Wait for the goal.
                count_until_client_ -> wait_for_action_server();
                RCLCPP_INFO(this->get_logger(), "Action server is available.");
        
                // Create a goal.
                auto goal = CountUntil::Goal();
                goal.target_number = target_number;
                goal.period = period;
        
                // callbacks Register
                auto options = rclcpp_action::Client<CountUntil>::SendGoalOptions();
                options.result_callback = 
                    std::bind(&CountUntilClientNode::goal_result_callback, this, std::placeholders::_1);
                options.goal_response_callback = 
                    std::bind(&CountUntilClientNode::goal_response_callback, this, std::placeholders::_1);
                options.feedback_callback = 
                    std::bind(&CountUntilClientNode::goal_feedback_callback, this, std::placeholders::_1 , std::placeholders::_2);
                
                // Send the goal.
                RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
                count_until_client_ -> async_send_goal(goal, options);
                
                // cancel_timer_ = this->create_wall_timer(
                //     std::chrono::seconds(2),
                //     std::bind(&CountUntilClientNode::timer_callback, this));
        
            }
        
        private:
            rclcpp_action::Client<CountUntil>::SharedPtr count_until_client_;
            rclcpp::TimerBase::SharedPtr cancel_timer_;
            std::shared_ptr<CountUntilGoalHandle> goal_handle_;
        
            // Cancel timer
            void timer_callback()
            {
                RCLCPP_INFO(this->get_logger(), "Cancel the goal!");
                count_until_client_ -> async_cancel_goal(goal_handle_);
                cancel_timer_ -> cancel();
            }
        
            // Callback to know if the goal was accepted or rejected
            void goal_response_callback(const CountUntilGoalHandle::SharedPtr &goal_handle)
            {
                if (!goal_handle) {
                    RCLCPP_INFO(this->get_logger(), "Goal got rejected");
                }
                else {
                    this -> goal_handle_ = goal_handle;
        
                    RCLCPP_INFO(this->get_logger(), "Goal got accepted");
                }
            }
        
            // Callback to receive the result once the goal is done
            void goal_result_callback(const CountUntilGoalHandle::WrappedResult &result)
            {
                auto status = result.code;
                if(status == rclcpp_action::ResultCode::SUCCEEDED){
                    RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
        
                }else if(status == rclcpp_action::ResultCode::ABORTED){
                    RCLCPP_INFO(this->get_logger(), "ABORTED");
        
                }
                else if (status == rclcpp_action::ResultCode::CANCELED) {
                    RCLCPP_WARN(this->get_logger(), "Canceled");
                }
        
                int reached_number = result.result -> reached_number;
                RCLCPP_INFO(this->get_logger(), "Result: %d", reached_number);
        
            }
            // Feedback
            // Callback to receive feedback during goal execution
            void goal_feedback_callback(const CountUntilGoalHandle::SharedPtr &goal_handle,
                                        const std::shared_ptr<const CountUntil::Feedback> feedback)
            {
                (void)goal_handle;
                int number = feedback->current_number;
                RCLCPP_INFO(this->get_logger(), "Got feedback: %d", number);
            }
        };
        
        int main(int argc, char **argv)
        {
            rclcpp::init(argc, argv);
            auto node = std::make_shared<CountUntilClientNode>();
        
            // 呼叫 send_goal，發送目標給 action server
            node->send_goal(10, 0.8);
        
            rclcpp::spin(node);
            rclcpp::shutdown();
            return 0;
        }
        
        ```

### 4. Queue goals

- Action Server

1. add a queue
    
    ```cpp
    #include <queue>
    std::queue<std::shared_ptr<GoalHandleCountUntil>> goal_queue_ ;
    ```
    
2. add a new goal into the queue（這一段還沒寫完）
