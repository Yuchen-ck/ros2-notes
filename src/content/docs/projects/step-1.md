---
title: "Step 1：Turtlesim 與 Service"
description: "查詢並呼叫 Turtlesim 內建的 service"
---

- 啟動Turtlesim 節點
    
    ```bash
    ros2 run turtlesim turtlesim_node
    ```
    
- 如何查詢Turtlesim內建的功能 ⇒ 目標是查到新增and刪除烏龜
    
    列出目前的 service，會看到 `/kill`、`/spawn`、`/clear`、`/reset` 等：

    ```bash
    ros2 service list
    ```
    
    - kill:  <https://docs.ros.org/en/api/turtlesim/html/srv/Kill.html>
        
        ```bash
        ros2 interface show turtlesim/srv/Kill
        ```
        
    - spawn: <https://docs.ros.org/en/api/turtlesim/html/srv/Spawn.html>
        
        ```bash
        ros2 interface show turtlesim/srv/Spawn
        ```
        
        - `kill`（turtlesim/Kill）：依名稱刪除烏龜
        - `spawn`（turtlesim/Spawn）：在 (x, y, theta) 生成烏龜並回傳名稱，名稱重複時會失敗

---

## ⭐KEY: HOW TO TRANSFER INTO ROS2 CODE ???

- **Turtlesim is Service Server.**
    - **提供刪除與新增的服務**
- I need to use the kill and spawn service. ⇒  I am **Service Client.**
    - 你的程式只需要向 Turtlesim 發送請求。

### 1. 查詢turtlesim內建的功能

```bash
cd /opt/ros/humble/share/turtlesim/srv/
```

- 執行結果: 列出所有可以用的service or message
    
    ![列出 turtlesim 的 srv 資料夾內容](../../../assets/projects/step-1/turtlesim-srv-list.png)

```bash
cat /opt/ros/humble/share/turtlesim/srv/Spawn.srv
cat /opt/ros/humble/share/turtlesim/srv/Kill.srv
```

`Spawn.srv` 的內容：

```text
float32 x
float32 y
float32 theta
string name # Optional.  A unique name will be created and returned if this is empty
---
string name
```

### 2. 關鍵: ROS2會把內建的功能直接包成標頭檔，可以直接使用。

- `Spawn.srv` → `#include "turtlesim/srv/spawn.hpp"`
- `Kill.srv` → `#include "turtlesim/srv/kill.hpp"`

這些標頭檔在安裝 `turtlesim` 時就已經產生，引用後就能呼叫服務。

⭐記得，你只是去呼叫turtlesim提供的服務!!!

### 3. 開始寫程式: 呼叫ros2 packages內建的功能(client) (0106第一次寫)

- 1\. Template ⭐⭐⭐⭐⭐
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "turtlesim/srv/kill.hpp"
    #include "turtlesim/srv/spawn.hpp"
    
    class TurtleController : public rclcpp::Node {
    public:
        TurtleController() : Node("turtle_controller") {
            // 宣告參數並獲取烏龜名稱
            this->declare_parameter("turtle_name", rclcpp::PARAMETER_STRING);
            turtle_name_ = this->get_parameter("turtle_name").as_string();
    
            // 創建服務客戶端
            kill_turtle_client_ = this->create_client<turtlesim::srv::Kill>("/kill");
            spawm_turtle_client_ = this->create_client<turtlesim::srv::Spawn>("/spawn");
    
            RCLCPP_INFO(this->get_logger(), "Service clients created for Turtlesim functions.");
    
            // 嘗試生成和刪除烏龜
            spawn_turtle(5.0, 5.0, 0.0);
            kill_turtle();
        }
    
    private:
    
        // 刪除功能
        void kill_turtle() {
            // a. 等待 Kill 服務啟動
            while (!kill_turtle_client_->wait_for_service(std::chrono::seconds(1))) {
                RCLCPP_WARN(this->get_logger(), "Waiting for the Kill service to be available...");
            }
    
            // b. 建立請求
            auto kill_request = std::make_shared<turtlesim::srv::Kill::Request>();
            kill_request->name = turtle_name_;
    
            RCLCPP_INFO(this->get_logger(), "Trying to remove turtle: %s", turtle_name_.c_str());
    
            // c. 發送請求並等待結果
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
    
        std::string turtle_name_;
        rclcpp::Client<turtlesim::srv::Kill>::SharedPtr kill_turtle_client_;
        rclcpp::Client<turtlesim::srv::Spawn>::SharedPtr spawm_turtle_client_;
    };
    
    int main(int argc, char **argv) {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<TurtleController>();
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    ```
    
- 2\. 改成multi-thread : 把function包進thread裡面
    - `&TurtleController::spawn_turtle` 和 `&TurtleController::kill_turtle` : 欲執行函數
    - 把兩個都獨立出來吧!
    - target: 一執行就生成一隻烏龜，三秒後刪除!
    
    ```cpp
      spawn_turtle_thread_ = std::thread(&TurtleController::spawn_turtle, this, 5.0, 5.0, 0.0);
      kill_turtle_thread_ = std::thread(&TurtleController::kill_turtle, this);
    ```
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "turtlesim/srv/kill.hpp"
    #include "turtlesim/srv/spawn.hpp"
    #include <thread>
    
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
    
            // 啟動多執行緒操作
            spawn_turtle_thread_ = std::thread(&TurtleController::spawn_turtle, this, 5.0, 5.0, 0.0);
            std::this_thread::sleep_for(std::chrono::seconds(3));
            kill_turtle_thread_ = std::thread(&TurtleController::kill_turtle, this);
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
    
        std::string turtle_name_;
        rclcpp::Client<turtlesim::srv::Kill>::SharedPtr kill_turtle_client_;
        rclcpp::Client<turtlesim::srv::Spawn>::SharedPtr spawn_turtle_client_;
    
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
    
    - ⭐ 將 **生成烏龜（spawn_turtle）** 和 **刪除烏龜（kill_turtle）** 的操作分開處理並不會直接影響到後續建立 **Action Server (`MoveTurtle`)** 的邏輯。原因是這兩者在功能上是相互獨立的，可以用不同的執行緒或回調處理，不影響 Action Server 的實現。⭐
- 3\. 課程的正確答案
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "turtlesim/srv/kill.hpp"
    #include "turtlesim/srv/spawn.hpp"
    
    class TurtleController : public rclcpp::Node 
    {
    public:
        TurtleController() : Node("turtle_controller")
        {
            this->declare_parameter("turtle_name", rclcpp::PARAMETER_STRING);
            turtle_name_ = this->get_parameter("turtle_name").as_string();
            cb_group_ = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
            spawn_turtle_client_ = this->create_client<turtlesim::srv::Spawn>(
                "/spawn", rmw_qos_profile_services_default, cb_group_);
            kill_turtle_client_ = this->create_client<turtlesim::srv::Kill>(
                "/kill", rmw_qos_profile_services_default, cb_group_);
            spawn_turtle_thread_ = std::thread(std::bind(&TurtleController::spawn_turtle, this));
        }
    
    private:
        void spawn_turtle()
        {
            spawn_turtle_client_->wait_for_service();
            auto request = std::make_shared<turtlesim::srv::Spawn::Request>();
            request->name = turtle_name_;
            request->x = 5.0;
            request->y = 5.0;
            RCLCPP_INFO(this->get_logger(), "Trying to spawn turtle");
            auto result = spawn_turtle_client_->async_send_request(request);
            RCLCPP_INFO(this->get_logger(), "New spawned turtle: %s", result.get()->name.c_str());
    
            std::this_thread::sleep_for(std::chrono::seconds(3));
            kill_turtle_thread_ = std::thread(std::bind(&TurtleController::kill_turtle, this));
        }
    
        void kill_turtle()
        {
            kill_turtle_client_->wait_for_service();
            auto request = std::make_shared<turtlesim::srv::Kill::Request>();
            request->name = turtle_name_;
            RCLCPP_INFO(this->get_logger(), "Trying to remove turtle");
            kill_turtle_client_->async_send_request(request);
            RCLCPP_INFO(this->get_logger(), "Turtle has been removed");
        }
    
        std::string turtle_name_;
        rclcpp::Client<turtlesim::srv::Spawn>::SharedPtr spawn_turtle_client_;
        rclcpp::Client<turtlesim::srv::Kill>::SharedPtr kill_turtle_client_;
        rclcpp::CallbackGroup::SharedPtr cb_group_;
    
        std::thread spawn_turtle_thread_;
        std::thread kill_turtle_thread_;
    };
    
    int main(int argc, char **argv)
    {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<TurtleController>();
        rclcpp::executors::MultiThreadedExecutor executor;
        executor.add_node(node);
        executor.spin();
        rclcpp::shutdown();
        return 0;
    }
    ```

### 4. 執行指令與結果

- build
    
    ```bash
    colcon build --packages-select final_project 
    ```
    
- implement
    
    ```bash
    # terminal 1
    ros2 run turtlesim turtlesim_node
    
    # terminal 2
    ros2 run final_project final_project --ros-args -p turtle_name:=abc
    ```
