---
title: "Actions：作業"
description: "用 Action 控制機器人直線移動，Python 與 C++ 解答"
---

### ROS 2 Actions 題目

**目標**: 設計一個行動伺服器與客戶端，用於控制機器人在一條直線上移動，具備以下需求：

1. **Action 定義**:
    - 機器人會接收兩個目標參數：
        - `int64 position`: 目標位置（例如：76m）。
        - `int64 velocity`: 每秒的移動增量（例如：7m/s）。
    - 伺服器提供：
        - 回饋 (Feedback): `int64 current_position`，表示機器人的即時位置。
        - 結果 (Result): 最終到達的位置，以及一則顯示成功或失敗的訊息。
2. **移動邏輯**:
    - 機器人按照目標增量 (velocity) 前進，直到到達或超過目標位置 (`position`)。
    - 如果加上速度後會超過目標位置，機器人應停止於目標位置，並成功完成目標。
3. **額外需求**:
    - 如果機器人在執行目標時收到一個新的有效目標，應中斷目前目標的執行，並開始執行新的目標。
    - 客戶端應能發送取消請求，立即停止機器人的移動。
4. **範例**:
    - 初始狀態: 機器人從 71m 開始。
    - 目標: `position = 76`，`velocity = 7`。
    - 移動邏輯:
        - 第一次移動: 71 + 7 = 78（超出目標）。
        - 機器人應調整，最終停止於 76m。
    - 結果: Position = 76m，訊息 = "目標成功到達"。

---

Python Version

- action server
    
    ```python
    import rclpy
    import time
    import threading
    from rclpy.node import Node
    from rclpy.action import ActionServer, GoalResponse ,CancelResponse
    from rclpy.action.server import ServerGoalHandle
    from my_robot_interfaces.action import MoveRobot
    from rclpy.executors import MultiThreadedExecutor
    from rclpy.callback_groups import ReentrantCallbackGroup
    
    class MoveRobotServerNode(Node):
        def __init__(self):
            super().__init__("move_robot_server")
    
            self.start_position = 20
            
            # multi-thread
            self.callback_group = ReentrantCallbackGroup()
            
            # for goal policy [new > old]
            self.goal_handle_ : ServerGoalHandle = None
            self.goal_lock_ = threading.Lock() # type: ignore
    
            self.count_until_server_ = ActionServer(
                self,
                MoveRobot,
                "move_robot",
                goal_callback = self.goal_callback,
                cancel_callback=self.cancel_callback,
                execute_callback = self.execute_callback,
                callback_group = self.callback_group  #將 goal_callback、cancel_callback 和 execute_callback 各自獨立運行在不同的執行緒中。
            ) 
    
            self.get_logger().info("Action server has been started.")
        
        # 1.
        def goal_callback(self, goal_request: MoveRobot.Goal):
    
            # 增加日誌以檢查接收到的目標值
            self.get_logger().info(f"Received goal: target_number={goal_request.position}, period={goal_request.velocity}")
            
            # Validate the goal request
            if goal_request.position < 0 or goal_request.position > 100 or goal_request.velocity <= 0: # REJECT the goal
                return GoalResponse.REJECT

            # Policy: Preempt the current goal if a new goal is received. 
            with self.goal_lock_:
                if self.goal_handle_ is not None and self.goal_handle_.is_active:
                    self.get_logger().info("A goal is already active, rejecting new goal")
                    self.goal_handle_.abort()
            
            self.get_logger().info("Accepting the goal.")
            return GoalResponse.ACCEPT
        # 2.
        def cancel_callback(self, goal_handle: ServerGoalHandle):
            self.get_logger().info("Received a cancel request")
            return CancelResponse.ACCEPT # 可取消任務  # or REJECT
    
        # 3. main code  
        def execute_callback(self,goal_handle: ServerGoalHandle):
            # 1. Get request from goal
            target_position = goal_handle.request.position
            velocity = goal_handle.request.velocity
            
            # 2. return parameters
            feedback = MoveRobot.Feedback()
            result = MoveRobot.Result()
            
            # 3. Start to Execute the action !!! ***
            self.get_logger().info("Executing the goal")
    
            current_position = self.start_position
    
            # 使用 while loop 模擬行動處理
            while current_position < 100:
                
                # Aborted
                if not goal_handle.is_active:
                    result.position = current_position
                    return result
    
                # 檢查是否收到取消請求
                if goal_handle.is_cancel_requested:
                    self.get_logger().info("Canceling the goal")
                    result.position = current_position
                    goal_handle.canceled()
                    return result
    
                # 如果下一步超過目標位置，手動調整到目標位置並完成
                if current_position >= target_position:
                    current_position = target_position
                    feedback.current_position = current_position
                    result.position = current_position
                    self.get_logger().info(f"Reached the target position: {current_position}")
                    self.get_logger().info(f"Feedback position: {feedback.current_position}")
                    return result
    
                # 發送反饋數據
                feedback.current_position = current_position
                goal_handle.publish_feedback(feedback)
                self.get_logger().info(f"Current position: {current_position}")
    
                # 模擬移動延遲
                time.sleep(1)
    
                # 更新位置
                current_position += velocity
    
            # 如果目標未達成，返回結果
            result.position = current_position
            if result.position >= target_position:
                result.position = target_position
            self.get_logger().info(f"Final Result position: {result.position}")
            goal_handle.succeed()
            return result
    
    def main(args=None):
        rclpy.init(args=args)
        node = MoveRobotServerNode()
        executor = MultiThreadedExecutor()
        rclpy.spin(node, executor)
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    ```
    
- action client
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    from rclpy.node import Node
    from rclpy.action import ActionClient
    from rclpy.action.client import ClientGoalHandle ,GoalStatus
    from my_robot_interfaces.action import MoveRobot
    
    class CountUntilClientNode(Node):
    
        def __init__(self):
            super().__init__("count_until_client")
            self.count_until_client_ = ActionClient(self, MoveRobot, "move_robot")
    
        def send_goal(self, position, velocity):
            # Wait for the server
            self.get_logger().info("Waiting for action server...")
            self.count_until_client_.wait_for_server()
            self.get_logger().info("Action server available.")
    
            # Create a goal
            goal = MoveRobot.Goal()
            goal.position = position
            goal.velocity = velocity
    
            # Send the goal
            self.get_logger().info("Sending goal")
            self.count_until_client_. \
                send_goal_async(goal, feedback_callback = self.goal_feedback_callback). \
                add_done_callback(self.goal_response_callback)
            
            # # Send a cancel request 2 seconds later
            self.timer_ = self.create_timer(100.0, self.cancel_goal)
    
        def cancel_goal(self):
            self.get_logger().info("Send a cancel request")
            self.goal_handle_.cancel_goal_async()
            self.timer_.cancel()
            
        # A. Server must accept the goal before executing the task.
        def goal_response_callback(self, future):
            try:
                self.goal_handle_ : ClientGoalHandle = future.result()
    
                # 1. Server didn't accept the goal.
                if not self.goal_handle_.accepted:
                    self.get_logger().info("Goal got rejected.")
                    return
                
                # 2. Server ACCEPT the goal.
                self.get_logger().info("Goal got accepted. ")
                self.goal_handle_.get_result_async().add_done_callback(self.goal_result_callback)
            
            except Exception as e:
                self.get_logger().error(f"Goal response callback failed: {e}")
    
        # A'. Feedback: During execution, return the current status (does NOT affect the Action state machine).
        def goal_feedback_callback(self, feedback_msg):
            number = feedback_msg.feedback.current_position
            self.get_logger().info("Got feedback: " + str(number))
            
            # Feedback: 也可以放Cancel goal的條件 但12/9不會寫=-= 
            # if number > 3 : 
            #     self.cancel_goal

        # B. After completing the task, the server sends the result to the client.
        def goal_result_callback(self, future):
            try:
                status = future.result().status
                result = future.result().result
                self.get_logger().info("Result: " + str(result.position))
    
                if status == GoalStatus.STATUS_SUCCEEDED:
                    self.get_logger().info("Success")
                elif status == GoalStatus.STATUS_ABORTED:
                    self.get_logger().error("Aborted")
                elif  status == GoalStatus.STATUS_CANCELED:
                    self.get_logger().warn("CANCELED")
    
                self.get_logger().info("Result: " + str(result.position))
    
            except Exception as e:
                self.get_logger().error(f"Result callback failed: {e}")
    
    def main(args=None):
        rclpy.init(args=args)
        node = CountUntilClientNode()
        # Send a goal to count to 10 with a period of 0.5 seconds
        # *** IMPORTANT *** 
        node.send_goal(98, 7)  
        rclpy.spin(node)
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    
    ```

C++ Version

- action server
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/move_robot.hpp"
    #include <chrono>
    #include <thread>
    #include <mutex>
    
    using MoveRobot = my_robot_interfaces::action::MoveRobot;
    using GoalHandleMoveRobot = rclcpp_action::ServerGoalHandle<MoveRobot>;
    
    class MoveRobotServerNode : public rclcpp::Node
    {
    public:
        MoveRobotServerNode()
        : Node("move_robot_server"), start_position_(20)
        {
            cb_group_ = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
            action_server_ = rclcpp_action::create_server<MoveRobot>(
                this,
                "move_robot",
                std::bind(&MoveRobotServerNode::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&MoveRobotServerNode::handle_cancel, this, std::placeholders::_1),
                std::bind(&MoveRobotServerNode::handle_accepted, this, std::placeholders::_1),
                rcl_action_server_get_default_options(),
                cb_group_
            );
    
            RCLCPP_INFO(this->get_logger(), "Action server has been started.");
        }
    
    private:
        rclcpp_action::Server<MoveRobot>::SharedPtr action_server_;
        rclcpp::CallbackGroup::SharedPtr cb_group_;
        std::shared_ptr<GoalHandleMoveRobot> goal_handle_;
        std::mutex mutex_;
        rclcpp_action::GoalUUID preempted_goal_id_;
        int start_position_ = 20;
    
        rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const MoveRobot::Goal> goal)
        {
            (void)uuid;
            RCLCPP_INFO(this->get_logger(), "Received goal: target_position=%ld, velocity=%ld", goal->position, goal->velocity);
    
            if (goal->position < 0 || goal->position > 100 || goal->velocity <= 0) {
                RCLCPP_WARN(this->get_logger(), "Rejecting goal.");
                return rclcpp_action::GoalResponse::REJECT;
            }
    
            {
                std::lock_guard<std::mutex> lock(mutex_);
                if (goal_handle_ && goal_handle_->is_active()) {
                    RCLCPP_INFO(this->get_logger(), "Preempting current goal.");
                    preempted_goal_id_ = goal_handle_->get_goal_id();
                }
            }
    
            RCLCPP_INFO(this->get_logger(), "Accepting goal.");
            return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
        }
    
        rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<GoalHandleMoveRobot> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Received cancel request.");
            return rclcpp_action::CancelResponse::ACCEPT;
        }
    
        void handle_accepted(const std::shared_ptr<GoalHandleMoveRobot> goal_handle)
        {
            std::thread(&MoveRobotServerNode::execute_goal, this, goal_handle).detach();
        }
    
        void execute_goal(const std::shared_ptr<GoalHandleMoveRobot> goal_handle)
        {
            {
                std::lock_guard<std::mutex> lock(mutex_);
                goal_handle_ = goal_handle;
            }
    
            RCLCPP_INFO(this->get_logger(), "Executing goal.");
    
            int current_position = start_position_;
            int target_position = goal_handle->get_goal()->position;
            int velocity = goal_handle->get_goal()->velocity;
    
            auto feedback = std::make_shared<MoveRobot::Feedback>();
            auto result = std::make_shared<MoveRobot::Result>();
    
            while (current_position <= target_position) {
                {
                    std::lock_guard<std::mutex> lock(mutex_);
                    if (goal_handle->get_goal_id() == preempted_goal_id_) {
                        result->position = current_position;
                        goal_handle->abort(result);
                        return;
                    }
                }
    
                if (goal_handle->is_canceling()) {
                    result->position = current_position;
                    goal_handle->canceled(result);
                    return;
                }
    
                feedback->current_position = current_position;
                goal_handle->publish_feedback(feedback);
                RCLCPP_INFO(this->get_logger(), "Current position: %d", current_position);
    
                if (current_position >= target_position) {
                    result->position = target_position;
                    goal_handle->succeed(result);
                    RCLCPP_INFO(this->get_logger(), "Reached target position: %d", target_position);
                    return;
                }
    
                std::this_thread::sleep_for(std::chrono::seconds(1));
                current_position += velocity;
            }
            result->position = target_position;
            goal_handle->succeed(result);
            RCLCPP_INFO(this->get_logger(), "Reached target position: %d", target_position);
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<MoveRobotServerNode>();
        rclcpp::executors::MultiThreadedExecutor executor;
        executor.add_node(node);
        executor.spin();
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
- action client
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "my_robot_interfaces/action/move_robot.hpp"
    
    using MoveRobot = my_robot_interfaces::action::MoveRobot;
    using MoveRobotGoalHandle = rclcpp_action::ClientGoalHandle<MoveRobot>;
    
    class MoveRobotClientNode : public rclcpp::Node
    {
    public:
        MoveRobotClientNode() : Node("move_robot_client")
        {
            count_until_client_ = rclcpp_action::create_client<MoveRobot>(this, "move_robot");
            RCLCPP_INFO(this->get_logger(), "Waiting for action server...");
        }
    
        // Move the send_goal function to public so that it can be called from the main function.
        void send_goal(int64_t target_position, int64_t velocity)
        {
            // Wait for the goal.
            count_until_client_ -> wait_for_action_server();
            RCLCPP_INFO(this->get_logger(), "Action server is available.");
    
            // Create a goal.
            auto goal = MoveRobot::Goal();
            goal.position = target_position;
            goal.velocity = velocity;
    
            // callbacks Register
            auto options = rclcpp_action::Client<MoveRobot>::SendGoalOptions();
            options.result_callback = 
                std::bind(&MoveRobotClientNode::goal_result_callback, this, std::placeholders::_1);
            options.goal_response_callback = 
                std::bind(&MoveRobotClientNode::goal_response_callback, this, std::placeholders::_1);
            options.feedback_callback = 
                std::bind(&MoveRobotClientNode::goal_feedback_callback, this, std::placeholders::_1 , std::placeholders::_2);
            
            // Send the goal.
            RCLCPP_INFO(this->get_logger(), "Send the goal to server.");
            count_until_client_ -> async_send_goal(goal, options);
    
        }
    
    private:
        rclcpp_action::Client<MoveRobot>::SharedPtr count_until_client_;
        std::shared_ptr<MoveRobotGoalHandle> goal_handle_;
    
        // Callback to know if the goal was accepted or rejected
        void goal_response_callback(const MoveRobotGoalHandle::SharedPtr &goal_handle)
        {
            if (!goal_handle) {
                RCLCPP_INFO(this->get_logger(), "Goal got rejected");
            }
            else {
                RCLCPP_INFO(this->get_logger(), "Goal got accepted");
            }
        }
    
        // Callback to receive the result once the goal is done
        void goal_result_callback(const MoveRobotGoalHandle::WrappedResult &result)
        {
            auto status = result.code;
            if(status == rclcpp_action::ResultCode::SUCCEEDED){
                RCLCPP_INFO(this->get_logger(), "SUCCEEDED");
    
            }else if(status == rclcpp_action::ResultCode::ABORTED){
                RCLCPP_INFO(this->get_logger(), "ABORTED");
    
            }
            RCLCPP_INFO(this->get_logger(), "Final result: position=%ld", static_cast<long int>(result.result -> position));
    
        }
        // Feedback
        // Callback to receive feedback during goal execution
        void goal_feedback_callback(const MoveRobotGoalHandle::SharedPtr &goal_handle,
                                    const std::shared_ptr<const MoveRobot::Feedback> feedback)
        {
            (void)goal_handle;
            RCLCPP_INFO(this->get_logger(), "Feedback received: current_position=%ld", static_cast<long int>(feedback->current_position));
        }
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<MoveRobotClientNode>();
    
        // 呼叫 send_goal，發送目標給 action server
        node->send_goal(98, 7);
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```

結論: 搞懂概念就能快速解決，,main function使用`while loop`解決
