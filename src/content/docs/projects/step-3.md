---
title: "Step 3：Lifecycle"
description: "把 Action Server 改寫成 Lifecycle node"
---

- 策略: 將 Action Server 的初始化放在 `on_configure` 階段，並在 `on_activate` 階段啟用它，在 `on_deactivate` 和 `on_shutdown` 階段關閉它，這樣可以有效提高節點的靈活性和穩定性，並完全符合 ROS 2 的 Lifecycle 節點設計理念。
- 使用lifecycle，程式碼架構要全部打掉重練!
    - Lifecycle Template : The five states are in `public`.
        - 五大階段都放在`public`
            
            ```cpp
            class MyLifecycleNode : public rclcpp_lifecycle::LifecycleNode
            {
            public:
                MyLifecycleNode() : LifecycleNode("my_lifecycle_node") {}
            
                // Lifecycle 回調函數 (public)
                LifecycleCallbackReturn on_configure(const rclcpp_lifecycle::State &) override {
                    // 配置邏輯
                    return LifecycleCallbackReturn::SUCCESS;
                }
            
                LifecycleCallbackReturn on_activate(const rclcpp_lifecycle::State &) override {
                    // 激活邏輯
                    return LifecycleCallbackReturn::SUCCESS;
                }
            
                LifecycleCallbackReturn on_deactivate(const rclcpp_lifecycle::State &) override {
                    // 停用邏輯
                    return LifecycleCallbackReturn::SUCCESS;
                }
            
                LifecycleCallbackReturn on_cleanup(const rclcpp_lifecycle::State &) override {
                    // 清理邏輯
                    return LifecycleCallbackReturn::SUCCESS;
                }
            
                LifecycleCallbackReturn on_shutdown(const rclcpp_lifecycle::State &) override {
                    // 關機邏輯
                    return LifecycleCallbackReturn::SUCCESS;
                }
            
            private:
                // 私有輔助函數或成員變數 (private)
                void helper_function() {}
            };
            ```
            
    - full code
        
        ```cpp
        #include "rclcpp/rclcpp.hpp" //this->now() timer inclusion
        #include "rclcpp_action/rclcpp_action.hpp"
        #include "rclcpp_lifecycle/lifecycle_node.hpp"
        
        #include "turtlesim/srv/kill.hpp"
        #include "turtlesim/srv/spawn.hpp"
        #include "move_turtle_interfaces/action/move_turtle.hpp"
        
        #include "geometry_msgs/msg/twist.hpp"
        
        // learn how to set the name of parameters
        using Twist = geometry_msgs::msg::Twist;
        using MoveTurtle = move_turtle_interfaces::action::MoveTurtle;
        using MoveTurtleGoalHandle = rclcpp_action::ServerGoalHandle<MoveTurtle>;
        
        using LifecycleCallbackReturn = 
            rclcpp_lifecycle::node_interfaces::LifecycleNodeInterface::CallbackReturn;
        
        using namespace std::placeholders;
        using namespace std::chrono_literals;
        
        class TurtleController : public rclcpp_lifecycle::LifecycleNode {
        public:
            TurtleController() : rclcpp_lifecycle::LifecycleNode("turtle_controller") 
            {
                // 宣告參數並獲取烏龜名稱
                this->declare_parameter("turtle_name", rclcpp::PARAMETER_STRING);
                turtle_name_ = this->get_parameter("turtle_name").as_string();
        
                // ***revise the setting ***
                /* 
                // 創建服務客戶端
                kill_turtle_client_ = this->create_client<turtlesim::srv::Kill>("/kill");
                spawn_turtle_client_ = this->create_client<turtlesim::srv::Spawn>("/spawn");
        
                RCLCPP_INFO(this->get_logger(), "Clients created for Turtlesim services.");
        
                // create action server
                this->move_action_server_ = rclcpp_action::create_server<MoveTurtle>(
                    this,
                    "move_turtle_" + turtle_name_,
                    std::bind(&TurtleController::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                    std::bind(&TurtleController::handle_cancel, this, std::placeholders::_1),
                    std::bind(&TurtleController::handle_accepted, this, std::placeholders::_1)
                );
                
                //publisher: let the turtle move!!!
                cmd_vel_publisher_ = this->create_publisher<Twist>("/" + turtle_name_ + "/cmd_vel", 10);
        
                // 啟動多執行緒操作
                spawn_turtle_thread_ = std::thread(&TurtleController::spawn_turtle, this, 5.0, 5.0, 0.0);
                // std::this_thread::sleep_for(std::chrono::seconds(3));
                // kill_turtle_thread_ = std::thread(&TurtleController::kill_turtle, this); // do not kill the turlte
                */   
            }
            
            // 1. initial state is in on_configure.
            LifecycleCallbackReturn on_configure(const rclcpp_lifecycle::State &previous_state)
            {
                (void)previous_state;
                // "The two clients and the action server must be capable of parallel processing."
                turtle_name_ = this->get_parameter("turtle_name").as_string();
                spawn_turtle_client_ = this->create_client<turtlesim::srv::Spawn>(
                    "/spawn", rmw_qos_profile_services_default, cb_group_);
                kill_turtle_client_ = this->create_client<turtlesim::srv::Kill>(
                    "/kill", rmw_qos_profile_services_default, cb_group_);
                cmd_vel_publisher_ = this->create_publisher<Twist>("/" + turtle_name_ + "/cmd_vel", 10);
                move_action_server_ = rclcpp_action::create_server<MoveTurtle>(
                    this,
                    "move_turtle_" + turtle_name_,
                    std::bind(&TurtleController::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                    std::bind(&TurtleController::handle_cancel, this, std::placeholders::_1),
                    std::bind(&TurtleController::handle_accepted, this, std::placeholders::_1),
                    rcl_action_server_get_default_options(),
                    cb_group_
                );
                RCLCPP_INFO(this->get_logger(), "Action server has been started");
                spawn_turtle(0.5 ,0.5 ,0.2);
                return LifecycleCallbackReturn::SUCCESS;
            }
        
            // 2. same as on_shutdown
            LifecycleCallbackReturn on_cleanup(const rclcpp_lifecycle::State &previous_state)
            {
                (void)previous_state;
                kill_turtle();
                spawn_turtle_client_.reset();
                kill_turtle_client_.reset();
                cmd_vel_publisher_.reset();
                move_action_server_.reset();
                return LifecycleCallbackReturn::SUCCESS;
            }
        
            // 3. on_activate 
            LifecycleCallbackReturn on_activate(const rclcpp_lifecycle::State &previous_state)
            {
                server_activated_ = true;
                rclcpp_lifecycle::LifecycleNode::on_activate(previous_state);
                return LifecycleCallbackReturn::SUCCESS;
            }
        
            // 4. on_deactivate 
            LifecycleCallbackReturn on_deactivate(const rclcpp_lifecycle::State &previous_state)
            {
                server_activated_ = false;
                rclcpp_lifecycle::LifecycleNode::on_deactivate(previous_state);
                return LifecycleCallbackReturn::SUCCESS;
            }
        
            // 5. same as on_cleanup
            LifecycleCallbackReturn on_shutdown(const rclcpp_lifecycle::State &previous_state)
            {
                (void)previous_state;
                kill_turtle();
                spawn_turtle_client_.reset();
                kill_turtle_client_.reset();
                cmd_vel_publisher_.reset();
                move_action_server_.reset();
                return LifecycleCallbackReturn::SUCCESS;
            }
        
        private:
            // for spawn client
            void spawn_turtle(double x, double y, double theta) {
                // 等待 Spawn 服務
                while (!spawn_turtle_client_->wait_for_service(std::chrono::seconds(1))) {
                    RCLCPP_WARN(this->get_logger(), "Waiting for the Spawn service to be available...");
                }
        
                // 建立請求
                auto spawn_request = std::make_shared<turtlesim::srv::Spawn::Request>();
                spawn_request->x = x;
                spawn_request->y = y;
                spawn_request->theta = theta;
                spawn_request->name = turtle_name_;
        
                RCLCPP_INFO(this->get_logger(), "Sending spawn request for turtle '%s'", turtle_name_.c_str());
        
                // 發送請求並等待結果
                auto future = spawn_turtle_client_->async_send_request(spawn_request);
                try {
                    future.wait();
                    if (future.valid()) {
                        RCLCPP_INFO(this->get_logger(), "Turtle '%s' has been spawned successfully!", turtle_name_.c_str());
                    }
                } catch (const std::exception &e) {
                    RCLCPP_ERROR(this->get_logger(), "Failed to spawn turtle '%s': %s", turtle_name_.c_str(), e.what());
                }
            }
        
            // for kill client
            void kill_turtle() {
                // 等待 Kill 服務
                while (!kill_turtle_client_->wait_for_service(std::chrono::seconds(1))) {
                    RCLCPP_WARN(this->get_logger(), "Waiting for the Kill service to be available...");
                }
        
                // 建立請求
                auto kill_request = std::make_shared<turtlesim::srv::Kill::Request>();
                kill_request->name = turtle_name_;
        
                RCLCPP_INFO(this->get_logger(), "Sending kill request for turtle '%s'", turtle_name_.c_str());
        
                // 發送請求並等待結果
                auto future = kill_turtle_client_->async_send_request(kill_request);
                try {
                    future.wait();
                    if (future.valid()) {
                        RCLCPP_INFO(this->get_logger(), "Turtle '%s' has been removed successfully!", turtle_name_.c_str());
                    }
                } catch (const std::exception &e) {
                    RCLCPP_ERROR(this->get_logger(), "Failed to remove turtle '%s': %s", turtle_name_.c_str(), e.what());
                }
            }
        
            // *** for move action server ***
        
            // 1. handle_goal
            rclcpp_action::GoalResponse handle_goal(const rclcpp_action::GoalUUID & uuid, std::shared_ptr<const MoveTurtle::Goal> goal)
            {
                (void)uuid;
                RCLCPP_INFO(this->get_logger(), "Received new goal: linear_vel_x=%.2f, angular_vel_z=%.2f, duration_sec=%.2f",
                            goal->linear_vel_x, goal->angular_vel_z, goal->duration_sec);
                
                // add a turn ON/OFF boolean.
                if (!server_activated_) 
                {
                  RCLCPP_WARN(this->get_logger(), "Action server not activated yet");
                  return rclcpp_action::GoalResponse::REJECT;
                }
        
                // Goal policy
                {
                    std::lock_guard<std::mutex> lock(mutex_);
                    if (goal_handle_) {
                        if (goal_handle_->is_active()) {
                            RCLCPP_WARN(this->get_logger(), "Current goal still active");
                            return rclcpp_action::GoalResponse::REJECT;
                        }
                    }
                }
        
                // Validate new goal
                if ((fabs(goal->linear_vel_x) > 3.0)  ||
                    (fabs(goal->angular_vel_z) > 2.0) ||
                    (goal->duration_sec <= 0.0)) {
                    RCLCPP_WARN(this->get_logger(), "Invalid goal");
                    return rclcpp_action::GoalResponse::REJECT;
                }
        
                return rclcpp_action::GoalResponse::ACCEPT_AND_EXECUTE;
            }
        
            // 2. handle_cancel 
            rclcpp_action::CancelResponse handle_cancel([[maybe_unused]] const std::shared_ptr<MoveTurtleGoalHandle> goal_handle)
            {
                RCLCPP_INFO(this->get_logger(), "Received cancel request.");
                return rclcpp_action::CancelResponse::ACCEPT;
            }
        
            // 3. handle_accepted 
            //   (accepted_callback): server acecpt the goal , then can start to execute the main code.
            void handle_accepted(const std::shared_ptr<MoveTurtleGoalHandle> goal_handle)
            {
                std::thread{std::bind(&TurtleController::execute_goal, this, goal_handle)}.detach();
            }
        
            // main function.
            void execute_goal(const std::shared_ptr<MoveTurtleGoalHandle> goal_handle)
            {
                RCLCPP_INFO(this->get_logger(), "Executing the moving goal.");
        
                // Get request from goal
                double move_linear_vel_x = goal_handle->get_goal()->linear_vel_x;
                double move_angular_vel_z = goal_handle->get_goal()-> angular_vel_z;
                double duration_sec = goal_handle->get_goal()-> duration_sec;
                int duration_second = static_cast<int>(duration_sec); //type casting in C++
        
                // timer setting
                auto start_time = this->now();
        
                // result
                auto result = std::make_shared<MoveTurtle::Result>(); 
        
                rclcpp::Rate rate(10); // 設定迴圈頻率 (10 Hz)
        
                while( (this->now() - start_time).seconds() < duration_second)
                {
                    if (goal_handle->is_canceling()) {
                        result->success = false;
                        result -> message = "Failure: Goal canceled by the client.";
                        goal_handle->canceled(result);
        
                        // 停止烏龜移動
                        auto twist_msg = geometry_msgs::msg::Twist();
                        twist_msg.linear.x = 0.0;
                        twist_msg.angular.z = 0.0;
                        cmd_vel_publisher_->publish(twist_msg);
                        return;
                        
                    }
        
                    // let the turtle move .... => Need a publisher!!!
        
                    //
                    // 構造速度消息
                    auto twist_msg = Twist();
                    twist_msg.linear.x = move_linear_vel_x;  
                    twist_msg.angular.z = move_angular_vel_z;
        
                    //  發布消息
                    cmd_vel_publisher_->publish(twist_msg);
                    rate.sleep();
                }   
        
                // 停止烏龜移動
                auto twist_msg = geometry_msgs::msg::Twist();
                twist_msg.linear.x = 0.0;
                twist_msg.angular.z = 0.0;
                cmd_vel_publisher_->publish(twist_msg);
        
                // 設置結果
                result->success = true;
                result->message = "Success: Turtle moved as requested.";
                goal_handle->succeed(result);
        
                RCLCPP_INFO(this->get_logger(), "Goal executed successfully.");
        
            }
        
            std::string turtle_name_;
            rclcpp::Client<turtlesim::srv::Kill>::SharedPtr kill_turtle_client_;
            rclcpp::Client<turtlesim::srv::Spawn>::SharedPtr spawn_turtle_client_;
        
            rclcpp_action::Server<MoveTurtle>::SharedPtr move_action_server_;
            
            // *** Publish Twist messages to control the turtle's motion in Turtlesim ***
            rclcpp::Publisher<Twist>::SharedPtr cmd_vel_publisher_;
            
            std::thread spawn_turtle_thread_;
            std::thread kill_turtle_thread_;
        
            std::shared_ptr<MoveTurtleGoalHandle> goal_handle_;
            std::mutex mutex_;
            rclcpp::CallbackGroup::SharedPtr cb_group_;
        
            bool server_activated_;
        
        };
        
        int main(int argc, char **argv) {
            rclcpp::init(argc, argv);
            auto node = std::make_shared<TurtleController>();
        
            // 使用 MultiThreadedExecutor 執行節點
            rclcpp::executors::MultiThreadedExecutor executor;
            executor.add_node(node->get_node_base_interface());
            executor.spin();
        
            rclcpp::shutdown();
            return 0;
        }
        
        ```

### 1. `on_configure`: 初始化階段

- 請考慮**Callback Group:** 因為專案中有publisher, service client, action server。
    - **Callback Group** 是用來管理 **ROS 2 節點內部回調執行方式** 的工具。
    - 當節點中有多個回調（例如服務、訂閱者、Action Server 等）時，Callback Group 幫助控制這些回調的執行策略，例如：
        - **是否允許併發處理**。
        - **哪些回調可以同時執行，哪些需要互斥執行**。
- 程式碼如下:
    
    ```cpp
    LifecycleCallbackReturn on_configure(const rclcpp_lifecycle::State &previous_state)
    {
        (void)previous_state;
    
        // 1. 設置參數
        turtle_name_ = this->get_parameter("turtle_name").as_string();
    
        // 2. 創建 Callback Group 並設置為可重入（Reentrant），允許回調平行處理
        cb_group_ = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
    
        // 3. 初始化服務客戶端，允許 Spawn 和 Kill 服務的請求平行執行
        spawn_turtle_client_ = this->create_client<turtlesim::srv::Spawn>(
            "/spawn", rmw_qos_profile_services_default, cb_group_);
        kill_turtle_client_ = this->create_client<turtlesim::srv::Kill>(
            "/kill", rmw_qos_profile_services_default, cb_group_);
    
        // 4. 初始化 Publisher，負責發布速度指令
        cmd_vel_publisher_ = this->create_publisher<Twist>("/" + turtle_name_ + "/cmd_vel", 10);
    
        // 5. 初始化 Action Server，負責處理移動目標，並與同一 Callback Group 共用平行處理能力
        move_action_server_ = rclcpp_action::create_server<MoveTurtle>(
            this,
            "move_turtle_" + turtle_name_,
            std::bind(&TurtleController::goal_callback, this, std::placeholders::_1, std::placeholders::_2),
            std::bind(&TurtleController::cancel_callback, this, std::placeholders::_1),
            std::bind(&TurtleController::handle_accepted, this, std::placeholders::_1),
            rcl_action_server_get_default_options(),
            cb_group_  // 使用 Reentrant Callback Group
        );
    
        // 6. 日誌顯示初始化完成
        RCLCPP_INFO(this->get_logger(), "Action server has been started.");
    
        // 7. 生成一隻烏龜（測試）
        spawn_turtle(0.5, 0.5, 0.2);
    
        // 8. 返回成功
        return LifecycleCallbackReturn::SUCCESS;
    }
    private:
    	rclcpp::CallbackGroup::SharedPtr cb_group_;  //預設為同步進行
    ```

### 2. on_activate: 啟動Action Server

- 啟動Action Server:
    - Action Server 本身沒有內建的啟用/停用機制。
        - 多**加一個bool值**，控制開關。
    
    ```cpp
    
      rclcpp_action::GoalResponse goal_callback(
          const rclcpp_action::GoalUUID &uuid, std::shared_ptr<const MoveTurtle::Goal> goal)
      {
          // Check if node is "activated"
          if (!server_activated_) {
              RCLCPP_WARN(this->get_logger(), "Action server not activated yet");
              return rclcpp_action::GoalResponse::REJECT;
          }
      }
    
    ```
    
- `on_activate`
    
    ```cpp
    	LifecycleCallbackReturn on_activate(const rclcpp_lifecycle::State &previous_state)
    	{
    	    server_activated_ = true;
    	    rclcpp_lifecycle::LifecycleNode::on_activate(previous_state);
    	    return LifecycleCallbackReturn::SUCCESS;
    	}
    ```
    
- `on_deactivate`
    
    ```cpp
    	LifecycleCallbackReturn on_deactivate(const rclcpp_lifecycle::State &previous_state)
    	{
    	    server_activated_ = false;
    	    rclcpp_lifecycle::LifecycleNode::on_deactivate(previous_state);
    	    return LifecycleCallbackReturn::SUCCESS;
    	}
    ```

### 3. on_cleanup and on_shutdown

- `on_cleanup`contract with `on_configure`
- `on_cleanup`and `on_shutdown` are the same.
    - `on_cleanup`
        
        ```cpp
          LifecycleCallbackReturn on_cleanup(const rclcpp_lifecycle::State &previous_state)
          {
              (void)previous_state;
              kill_turtle();
              spawn_turtle_client_.reset();
              kill_turtle_client_.reset();
              cmd_vel_publisher_.reset();
              move_action_server_.reset();
              return LifecycleCallbackReturn::SUCCESS;
          }
        
        ```
        
    - `on_shutdown`
        
        ```cpp
          LifecycleCallbackReturn on_shutdown(const rclcpp_lifecycle::State &previous_state)
          {
              (void)previous_state;
              kill_turtle();
              spawn_turtle_client_.reset();
              kill_turtle_client_.reset();
              cmd_vel_publisher_.reset();
              move_action_server_.reset();
              return LifecycleCallbackReturn::SUCCESS;
          }
        ```

完整程式碼請看本頁開頭的 full code。
