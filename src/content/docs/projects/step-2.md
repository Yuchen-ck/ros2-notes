---
title: "Step 2：用 Action 移動烏龜"
description: "自定義 Action interface 並移動烏龜"
---

- 用指令傳送烏龜該移動的速度與角速度，使用server action接收並移動烏龜
    
    ```bash
    ros2 action send_goal /move_turtle_abc my_robot_interfaces/action/MoveTurtle \
    "{linear_vel_x: 1.7, angular_vel_z: 1.1, duration_sec: 4}"
    ```
    
    - 目標為輸入以上指令，讓烏龜移動。

### 1. 自定義Action Interface

- 先前的嘗試都沒有成功，01/07 重新嘗試。
1. 創一個新的資料夾
    
    ```bash
    ros2 pkg create move_turtle_interfaces --build-type ament_cmake --dependencies rclcpp rclcpp_action geometry_msgs turtlesim example_interfaces
    ```
    
2. 新增`action` folder, not actions
    - add `MoveTurtle.action` file
        
        ⭐記得這個action的框架
        
        ```bash
        # Goal：定義目標參數
        float32 linear_vel_x       # 線速度
        float32 angular_vel_z      # 角速度
        float32 duration_sec       # 持續時間
        
        ---
        # Result：定義執行結果
        bool success               # 是否成功
        string message             # 執行的訊息
        
        ---
        # Feedback：定義過程中的反饋
        float32 remaining_time     # 剩餘時間
        ```
        
    - `packages.xml` 和 `CMakeLists.txt` 都要配置喔!
        - `packages.xml`
            
            ```xml
            <?xml version="1.0"?>
            <?xml-model href="http://download.ros.org/schema/package_format3.xsd" schematypens="http://www.w3.org/2001/XMLSchema"?>
            <package format="3">
              <name>move_turtle_interfaces</name>
              <version>0.0.0</version>
              <description>TODO: Package description</description>
              <maintainer email="yuchen@todo.todo">yuchen</maintainer>
              <license>TODO: License declaration</license>
            
              <buildtool_depend>ament_cmake</buildtool_depend>
            
              <build_depend>rosidl_default_generators</build_depend>
              <exec_depend>rosidl_default_runtime</exec_depend>
              <member_of_group>rosidl_interface_packages</member_of_group>
            
              <test_depend>ament_lint_auto</test_depend>
              <test_depend>ament_lint_common</test_depend>
            
              <export>
                <build_type>ament_cmake</build_type>
              </export>
            </package>
            
            ```
            
        - `CMakeLists.txt`
            
            ```cmake
            cmake_minimum_required(VERSION 3.8)
            project(move_turtle_interfaces)
            
            if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
              add_compile_options(-Wall -Wextra -Wpedantic)
            endif()
            
            # find dependencies
            find_package(ament_cmake REQUIRED)
            find_package(rosidl_default_generators REQUIRED)
            
            # set(msg_files
            #   "msg/HardwareStatus.msg"
            #   "msg/LedStateArray.msg"
            # )
            
            # set(srv_files
            #   "srv/ComputeRectangleArea.srv"
            #   "srv/SetLed.srv"
            # )
            
            set(action_files
              "action/MoveTurtle.action"
            )
            rosidl_generate_interfaces(${PROJECT_NAME}
              # ${msg_files}
              # ${srv_files}
              ${action_files}
            )
            ament_export_dependencies(rosidl_default_runtime)
            
            ament_package()
            
            ```
            
    - `colcon build`成功之後，可以慢慢找到`MoveTurtle.hpp`，代表自定義action已經完成。
        
        ![在 install 資料夾中找到 move_turtle.hpp](../../../assets/projects/step-2/move-turtle-hpp.png)
        
    - 也可以使用指令確認
        
        ```bash
        ros2 interface show move_turtle_interfaces/action/MoveTurtle
        ```
        
        ![ros2 interface show 顯示 MoveTurtle 的 Goal、Result 與 Feedback](../../../assets/projects/step-2/move-turtle-interface.png)

### 2. 配置上專案⭐

1. **如何配置上專案中做使用?**⭐⭐⭐
    - in c++ project :
        
        ⭐ 在`.vscode/c_cpp_properties.json`裡面加入新的include
        
        ![move_turtle_interfaces 安裝後的 include 資料夾](../../../assets/projects/step-2/install-include.png)
        
        ⭐ 加入`"/home/user/ros2_ws/install/move_turtle_interfaces/include/**",`
        
        ![c_cpp_properties.json 的 includePath 設定](../../../assets/projects/step-2/cpp-properties-json.png)
        
        - 完整碼如下
            
            ```json
            {
              "configurations": [
                {
                  "browse": {
                    "databaseFilename": "${default}",
                    "limitSymbolsToIncludedHeaders": false
                  },
                  "includePath": [
                    "/opt/ros/humble/include/**",
                    "/home/user/ros2_ws/src/actions_cpp/include/**",
                    "/home/user/ros2_ws/src/components_cpp/include/**",
                    "/home/user/ros2_ws/src/executors_cpp/include/**",
                    "/home/user/ros2_ws/src/final_project/include/**",
                    "/home/user/ros2_ws/src/lifecycle_cpp/include/**",
                    "/home/user/ros2_ws/src/my_cpp_pkg/include/**",
                    "/home/user/ros2_ws/install/move_turtle_interfaces/include/**",
                    "/usr/include/**"
                  ],
                  "name": "ROS",
                  "intelliSenseMode": "gcc-x64",
                  "compilerPath": "/usr/bin/gcc",
                  "cStandard": "gnu11",
                  "cppStandard": "c++14"
                }
              ],
              "version": 4
            }
            ```
            
    - `packages.xml` 和 `CMakeLists.txt` 都要配置喔! (黃色是關鍵)
        - `packages.xml`
            
            ```xml
            <?xml version="1.0"?>
            <?xml-model href="http://download.ros.org/schema/package_format3.xsd" schematypens="http://www.w3.org/2001/XMLSchema"?>
            <package format="3">
              <name>final_project</name>
              <version>0.0.0</version>
              <description>TODO: Package description</description>
              <maintainer email="yuchen@todo.todo">yuchen</maintainer>
              <license>TODO: License declaration</license>
            
              <buildtool_depend>ament_cmake</buildtool_depend>
            
              <depend>rclcpp</depend>
              <depend>turtlesim</depend>
              <depend>move_turtle_interfaces</depend>
              <depend>rclcpp_action</depend>
            
              <test_depend>ament_lint_auto</test_depend>
              <test_depend>ament_lint_common</test_depend>
            
              <export>
                <build_type>ament_cmake</build_type>
              </export>
            </package>
            ```
            
        - `CMakeLists.txt`
            
            ```cmake
            cmake_minimum_required(VERSION 3.8)
            project(final_project)
            
            if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
              add_compile_options(-Wall -Wextra -Wpedantic)
            endif()
            
            # find dependencies
            find_package(ament_cmake REQUIRED)
            find_package(rclcpp REQUIRED)
            find_package(turtlesim REQUIRED)
            find_package(rclcpp_action REQUIRED)
            find_package(move_turtle_interfaces REQUIRED)
            
            # 添加可執行檔案和源文件
            # 聲明節點所需的依賴項
            add_executable(final_project src/turtle_controller.cpp)
            ament_target_dependencies(final_project rclcpp rclcpp_action turtlesim move_turtle_interfaces)
            
            add_executable(action_movement src/action_movement.cpp)
            ament_target_dependencies(action_movement rclcpp rclcpp_action turtlesim move_turtle_interfaces)
            
            # 安裝節點
            install(TARGETS
              final_project
              action_movement
              DESTINATION lib/${PROJECT_NAME}
            )
            
            ament_package()
            
            ```

### 3. 開始撰寫移動烏龜的功能

- 先寫好template
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "turtlesim/srv/kill.hpp"
    #include "turtlesim/srv/spawn.hpp"
    #include <thread>
    #include "move_turtle_interfaces/action/move_turtle.hpp"
    #include "rclcpp_action/rclcpp_action.hpp"
    #include "geometry_msgs/msg/twist.hpp"
    // 功能繼續往上疊加
    // action server: move the turtle, so that main function is right here.
    
    // learn how to set the name of parameters
    using Twist = geometry_msgs::msg::Twist;
    using MoveTurtle = move_turtle_interfaces::action::MoveTurtle;
    using MoveTurtleGoalHandle = rclcpp_action::ServerGoalHandle<MoveTurtle>;
    
    class TurtleController : public rclcpp::Node {
    public:
        TurtleController() : Node("turtle_controller") {
            // 宣告參數並獲取烏龜名稱
            this->declare_parameter("turtle_name", rclcpp::PARAMETER_STRING);
            turtle_name_ = this->get_parameter("turtle_name").as_string();
    
            // 創建服務客戶端
            kill_turtle_client_ = this->create_client<turtlesim::srv::Kill>("/kill");
            spawn_turtle_client_ = this->create_client<turtlesim::srv::Spawn>("/spawn");
    
            RCLCPP_INFO(this->get_logger(), "Clients created for Turtlesim services.");
    
            // create action server
            this->move_action_server_ = rclcpp_action::create_server<MoveTurtle>(
                this,
                "move_turtle",
                std::bind(&TurtleController::handle_goal, this, std::placeholders::_1, std::placeholders::_2),
                std::bind(&TurtleController::handle_cancel, this, std::placeholders::_1),
                std::bind(&TurtleController::handle_accepted, this, std::placeholders::_1)
            );
    
            // 啟動多執行緒操作
            spawn_turtle_thread_ = std::thread(&TurtleController::spawn_turtle, this, 5.0, 5.0, 0.0);
            std::this_thread::sleep_for(std::chrono::seconds(3));
            // kill_turtle_thread_ = std::thread(&TurtleController::kill_turtle, this); // do not kill the turlte
        }
    
        ~TurtleController() {
            // 確保執行緒回收
            if (spawn_turtle_thread_.joinable()) {
                spawn_turtle_thread_.join();
            }
            if (kill_turtle_thread_.joinable()) {
                kill_turtle_thread_.join();
            }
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
    	     // TODO: 
        }
    
        std::string turtle_name_;
        rclcpp::Client<turtlesim::srv::Kill>::SharedPtr kill_turtle_client_;
        rclcpp::Client<turtlesim::srv::Spawn>::SharedPtr spawn_turtle_client_;
    
        rclcpp_action::Server<MoveTurtle>::SharedPtr move_action_server_;
        
        std::thread spawn_turtle_thread_;
        std::thread kill_turtle_thread_;
    
    };
    
    int main(int argc, char **argv) {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<TurtleController>();
    
        // 使用 MultiThreadedExecutor 執行節點
        rclcpp::executors::MultiThreadedExecutor executor;
        executor.add_node(node);
        executor.spin();
    
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
- 指定時間內(duration_sec)進行移動
    - 不需要新增一個計時器，使用`rclcpp::Clock`
        
        ```cpp
        while( (this->now() - start_time).seconds() < duration_sec)
        {
        	// MOVE THE TURTLE
        }  
        ```
        
- <u>如何讓烏龜動起來?</u>: 用turtlesim內建的功能!!!!
    - 查看官網敘述
        
        [ <https://wiki.ros.org/turtlesim> ]
        
        | 類型 | 名稱 | 說明 |
        | --- | --- | --- |
        | Subscribed | `turtleX/cmd_vel`（`geometry_msgs/Twist`） | 烏龜的線速度與角速度指令，執行 1 秒後逾時 |
        | Published | `turtleX/pose`（`turtlesim/Pose`） | 烏龜的 x、y、theta、線速度與角速度 |

        整理自 [turtlesim – ROS Wiki](https://wiki.ros.org/turtlesim)。
        
        - 根本看不懂該用哪一個`Twist.msg` or `Pose.msg`
            - `Twist.msg` : subscribe the topic, and let turtle move. [key: 學習看官網文件]
                
                以下是官方描述的關鍵句：
                
                > The linear and angular command(命令) velocity for turtle_X. The turtle will execute a velocity command for 1 second then timeout.
                > 
                
                這句話可以分解成幾個關鍵點：
                
                1. **"The linear and angular command velocity"**：
                    - 提到了關鍵詞 "command velocity"（命令速度）。
                    - **"Command"** 暗示這是一個指令，會觸發某種行為（例如運動）。
                2. **"The turtle will execute a velocity command"**：
                    - 這句明確告訴我們，烏龜會執行 "velocity command"。
                    - 也就是說，這個話題接收的是控制指令。
                3. **"for 1 second then timeout"**：
                    - 指出這個話題有一個超時機制（1 秒內沒收到新指令就會停止）。
                    - 這通常是運動控制話題的標準設計。
                - `Twist.msg`的結構: **必須寫一個 `publisher`，向 Turtlesim 的 `/cmd_vel` 話題發布速度消息，讓烏龜動起來!** (讓turtlesim去訂閱)
                    
                    ```text
                    # geometry_msgs/Twist
                    Vector3 linear
                    Vector3 angular
                    ```
                    
            - `Pose.msg` : publish the message.
        
    - 結論: **必須寫一個 `publisher`，向 Turtlesim 的 `/cmd_vel` 話題發布速度消息，讓烏龜動起來!** (讓turtlesim去訂閱)
        
        ```cpp
        void execute_goal(const std::shared_ptr<MoveTurtleGoalHandle> goal_handle)
        {
            RCLCPP_INFO(this->get_logger(), "Executing the moving goal.");
        
            // Get request from goal
            double move_linear_vel_x = goal_handle->get_goal()->linear_vel_x;
            double move_angular_vel_z = goal_handle->get_goal()-> angular_vel_z;
            double duration_sec = goal_handle->get_goal()-> duration_sec;
            int duration_sec = static_cast<int>(duration_sec); //type casting in C++
            auto start_time = this->now();
        
            auto result = std::make_shared<MoveTurtle::Result>(); 
        
            while( (this->now() - start_time).seconds() < duration_sec)
            {
                if (goal_handle->is_canceling()) {
                    result->success = false;
                    result -> message = "Failure: Goal canceled by the client.";
                    goal_handle->canceled(result);
                    return;
                }
                // let the turtle move...
                // need a publisher!!!
                
                // 構造速度消息
                auto twist_msg = Twist();
                twist_msg.linear.x = move_linear_vel_x;  
                twist_msg.angular.z = move_angular_vel_z;
        
                //  發布消息
                cmd_vel_publisher_->publish(twist_msg);
        
            }   
        
            // Set final state and return result
            result -> success = true;
            result -> message ="success";
            goal_handle->succeed(result);
        
        }
        ```

### 4. 記得加上goal policy，所以會需要用到mutux

- 完整代碼
    
    ```cpp
    #include "rclcpp/rclcpp.hpp" //this->now() timer inclusion
    #include "rclcpp_action/rclcpp_action.hpp"
    
    #include "turtlesim/srv/kill.hpp"
    #include "turtlesim/srv/spawn.hpp"
    #include <thread>
    #include "move_turtle_interfaces/action/move_turtle.hpp"
    
    #include "geometry_msgs/msg/twist.hpp"
    // 功能繼續往上疊加
    // action server: move the turtle, so that main function is right here.
    
    // learn how to set the name of parameters
    using Twist = geometry_msgs::msg::Twist;
    using MoveTurtle = move_turtle_interfaces::action::MoveTurtle;
    using MoveTurtleGoalHandle = rclcpp_action::ServerGoalHandle<MoveTurtle>;
    
    class TurtleController : public rclcpp::Node {
    public:
        TurtleController() : Node("turtle_controller") {
            // 宣告參數並獲取烏龜名稱
            this->declare_parameter("turtle_name", rclcpp::PARAMETER_STRING);
            turtle_name_ = this->get_parameter("turtle_name").as_string();
    
            // 創建服務客戶端
            kill_turtle_client_ = this->create_client<turtlesim::srv::Kill>("/kill");
            spawn_turtle_client_ = this->create_client<turtlesim::srv::Spawn>("/spawn");
    
            RCLCPP_INFO(this->get_logger(), "Clients created for Turtlesim services.");
    
            // create action server
            this->move_action_server_ = rclcpp_action::create_server<MoveTurtle>(
                this,
                "move_turtle",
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
        }
    
        ~TurtleController() {
            // 確保執行緒回收
            if (spawn_turtle_thread_.joinable()) {
                spawn_turtle_thread_.join();
            }
            // if (kill_turtle_thread_.joinable()) {
            //     kill_turtle_thread_.join();
            // }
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
            int duration_sec = static_cast<int>(duration_sec); //type casting in C++
    
            // timer setting
            auto start_time = this->now();
    
            // result
            auto result = std::make_shared<MoveTurtle::Result>(); 
    
            rclcpp::Rate rate(10); // 設定迴圈頻率 (10 Hz)
    
            while( (this->now() - start_time).seconds() < duration_sec)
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
    
    };
    
    int main(int argc, char **argv) {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<TurtleController>();
    
        // 使用 MultiThreadedExecutor 執行節點
        rclcpp::executors::MultiThreadedExecutor executor;
        executor.add_node(node);
        executor.spin();
    
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
- 執行指令整理
    
    ```bash
    # terminal 1
    colcon build --packages-select final_project
    source ~/.bashrc 
    	# source install/setup.bash
    ros2 run turtlesim turtlesim_node
    
    # terminal 2 #生成烏龜
    source ~/.bashrc 
    	# source install/setup.bash
    ros2 run final_project action_movement --ros-args -p turtle_name:=abc
    
    # terminal 3 #確定action服務，並指定烏龜進行移動
    source ~/.bashrc 
    	# source install/setup.bash
    ros2 action send_goal /move_turtle_abc move_turtle_interfaces/action/MoveTurtle "{linear_vel_x: 1.7, angular_vel_z: 1.1, duration_sec: 4}"
    
    ```
    
    - 執行畫面(01/07：花了一整天完成)
        
        ![送出 MoveTurtle goal 後，烏龜依指定速度畫出弧線](../../../assets/projects/step-2/turtle-moving.png)
