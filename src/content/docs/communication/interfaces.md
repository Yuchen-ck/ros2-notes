---
title: "Interfaces 通訊機制的訊息協定"
description: "自定義 msg 與 srv，並在 Python、C++ 專案中使用"
---

- Interfaces共有**訊息（`msg`）**、**服務（`srv`）** 和 **動作（`action`）**
    
    <https://docs.ros.org/en/humble/Concepts/Basic/About-Interfaces.html>
    
- 24.11.11: 學習如何`自定義`接口

---

## Create custom interfaces
- **1. Create custom `msg`**
    
    ### 1. 創建一個新的套件
    
    首先，您需要創建一個專門用於自定義訊息的套件。這樣做的好處是可以讓您更好地組織代碼並保持不同訊息定義的模組化。
    
    - 使用以下命令創建一個名為 `my_robot_interfaces` 的套件：
        
        ```bash
        ros2 pkg create my_robot_interfaces
        ```
        
    - 這個命令會創建一個新的資料夾，裡面包含套件的基礎結構，例如 `package.xml` 和 `CMakeLists.txt`。
    
    ### 2. 設置套件
    
    接下來需要修改套件的 `package.xml` 和 `CMakeLists.txt` 文件，來支援自定義的訊息生成。
    
    - **`package.xml`**：
        - 確保包含以下依賴項，以便生成訊息類型：
            
            ```xml
            <build_depend>rosidl_default_generators</build_depend>
            <exec_depend>rosidl_default_runtime</exec_depend>
            <member_of_group>rosidl_interface_packages</member_of_group>
            
            ```
            
    - **`CMakeLists.txt`**：不用逗號
        - 在 `CMakeLists.txt` 中，添加對 `msg` 資料夾的處理，確保訊息可以正確地生成。
        - 添加以下代碼片段：
            
            ```cmake
            cmake_minimum_required(VERSION 3.8)
            project(my_robot_interfaces)
            
            if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
              add_compile_options(-Wall -Wextra -Wpedantic)
            endif()
            
            # find dependencies
            find_package(ament_cmake REQUIRED)
            find_package(rosidl_default_generators REQUIRED)
            
            set(msg_files
              "msg/HardwareStatus.msg"
            )
            
            rosidl_generate_interfaces(${PROJECT_NAME}
              ${msg_files}
            )
            
            ament_package()
            ```

    ### 3. 創建 msg 資料夾並定義訊息
    
    - 在 `my_robot_interfaces` 資料夾中創建一個名為 `msg` 的資料夾。
    - 在 `msg` 資料夾中，創建 `.msg` 文件，例如 `MyCustomMessage.msg` 和 `HardwareStatus.msg`，用來定義您的訊息結構。
    - 在 `HardwareStatus.msg` 文件中，可以定義需要的欄位，例如：
        
        ```text
        int64 temperature
        bool are_motors_ready
        string debug_message
        ```
        
        ![my_robot_interfaces 套件中的 msg 資料夾與 HardwareStatus.msg](../../../assets/communication/interfaces/hardware-status-msg.png)

    ### 4. 編譯並使用自定義訊息
    
    - 編譯您的套件：
        
        ```bash
        colcon build
        
        ```
        
    - 編譯完成後，請記得**source**您的工作空間：
        
        ```bash
        source install/setup.bash
        
        ```
        
    - 這樣，您的自定義訊息就可以在其他節點中使用了。
    
    ### 5. 使用自定義訊息
    
    - 在您的 Python 或 C++ 節點中引入剛剛定義的訊息，並將其用於 Topic 通訊中。
    
    以上步驟即可幫助您創建和使用自定義的 ROS2 訊息，這樣可以滿足特定應用的需求，實現更加靈活的節點通訊。
    
- 2\. **Create custom** `srv`
    
    ### 1. 創建一個新的套件
    
    首先，您需要創建一個專門用於自定義訊息和服務的套件。這樣做的好處是可以讓您更好地組織代碼並保持不同訊息和服務定義的模組化。
    
    - 使用以下命令創建一個名為 `my_robot_interfaces` 的套件：
        
        ```bash
        ros2 pkg create my_robot_interfaces 
        ```
        
    - 這個命令會創建一個新的資料夾，裡面包含套件的基礎結構，例如 `package.xml` 和 `CMakeLists.txt`。
    
    ### 2. 設置套件
    
    接下來需要修改套件的 `package.xml` 和 `CMakeLists.txt` 文件，來支援自定義的訊息和服務生成。
    
    - **package.xml**：
        - 確保包含以下依賴項，以便生成訊息和服務類型：
            
            ```xml
            <build_depend>rosidl_default_generators</build_depend>
            <exec_depend>rosidl_default_runtime</exec_depend>
            <member_of_group>rosidl_interface_packages</member_of_group>
            
            ```
            
    - **CMakeLists.txt**：
        - 在 `CMakeLists.txt` 中，添加對 `msg` 和 `srv` 資料夾的處理，確保訊息和服務可以正確地生成。
        - 添加以下代碼片段：
            
            ```cmake
            find_package(rosidl_default_generators REQUIRED)
            
            set(msg_files
              "msg/MyCustomMessage.msg"
              "msg/HardwareStatus.msg"
            )
            
            set(srv_files
              "srv/ComputeSum.srv"
            )
            
            rosidl_generate_interfaces(${PROJECT_NAME}
              ${msg_files}
              ${srv_files}
            )
            
            ```

    ### 3. 創建 msg 和 srv 資料夾並定義訊息和服務
    
    - 在 `my_robot_interfaces` 資料夾中創建一個名為 `srv` 的資料夾。
    - 在 `srv` 資料夾中，創建 `.srv` 文件，例如 `ComputeSum.srv`，用來定義您的服務結構。
        - 檔名用 **CamelCase**（例如 `ComputeSum.srv`），欄位名稱才必須**全小寫**，單字之間用底線分隔
        - 在 `ComputeSum.srv` 文件中，定義請求和回應的欄位，例如：
            
            ```text
            int64 a
            int64 b
            ---
            int64 sum
            ```
            
        - 在這裡，`a` 和 `b` 是請求的輸入，`sum` 是回應的結果。
    
    ### 4. 編譯並使用自定義訊息和服務
    
    - 編譯您的套件：
        
        ```bash
        colcon build
        ```
        
    - 編譯完成後，請記得**source**您的工作空間：
        
        ```bash
        source install/setup.bash
        
        ```
        
    - 這樣，您的自定義訊息和服務就可以在其他節點中使用了。
    
    ### 5. 使用自定義服務
    
    - 用指令檢查是否自定義成功
        
        ```bash
        ros2 interface show my_robot_interfaces/srv/ComputeRectangleArea
        ```

---

## 加入自定義packages
- Python 加入自定義packages
    - 要在 Visual Studio Code 中打開這個設定畫面，您可以按照以下步驟進行：
        1. **打開命令面板**：
            - 使用快捷鍵 `Ctrl + Shift + P`（Windows 和 Linux）或 `Cmd + Shift + P`（Mac），然後輸入 "Preferences: Open Settings (UI)"，選擇並進入設定頁面。
        2. **在設定中搜尋**：
            - 在設定頁面上方的搜尋欄中輸入 `python path` 或 `Python Auto Complete Extra Paths`，這樣會顯示相關的設定選項。
        3. **編輯設定**：
            - 找到 **Python › Auto Complete: Extra Paths** 選項後，可以點擊旁邊的 `Edit in settings.json` 來手動添加您想要的自定義 package 路徑。
    
    ![VS Code 設定中的 Python Auto Complete Extra Paths](../../../assets/communication/interfaces/vscode-python-path.png)
    
    - 新增`"~/ros2_ws/install/my_robot_interfaces/local/lib/python3.10/dist-packages/my_robot_interfaces”`
        
        ![在 settings.json 加入自定義 interface 的 Python 路徑](../../../assets/communication/interfaces/vscode-settings-json.png)
        
- C++  加入自定義packages
    - 新增 `"~/ros2_ws/install/my_robot_interfaces/include/**”`
        
        ![在 c_cpp_properties.json 加入自定義 interface 的 include 路徑](../../../assets/communication/interfaces/vscode-cpp-properties.png)

---

### Homework

- question:
    
    ```mermaid
    flowchart LR
        B([Battery node<br/>Client]) -- "Request：LED 3 號，on" --> S[[set_led service]]
        S --> L([LED panel node<br/>Server])
        L -- "Response：success = true" --> S
        S --> B
        L --> T["/led_panel_state"]
    ```
    
    - 圓角框是 node，雙線框是 service，方框是 topic。
        - battery node(client): “battery_state”
        - LED panel node(server): integer arr
        - A custom `msg` definition for the “led_states” topic
            
            ```bash
            int64[] led_states
            ```
            
        - A custom `srv` definition for the “set_led” service
            
            ```bash
            # Request
            int64 led_number
            int64 state # 0:OFF / 1: ON
            ---
            # Response
            bool success
            ```
            
    - The battery is empty after 4 seconds, and then after 6 more seconds it’s full again.
        1. **開始時滿電**。
        2. 經過 **4 秒** 後變為「斷電」。
        3. **斷電後再等 6 秒** 才會再次變為「滿電」。
        
        換句話說，從滿電到再次滿電的完整週期是 **4 秒 + 6 秒 = 10 秒**。
        
        因此，在這個循環中：
        
        - 當滿電狀態持續 4 秒後，電池變為斷電。
        - 斷電狀態持續 6 秒後，電池再變為滿電。
        
        這樣就形成**一個 10 秒的週期，其中 4 秒是滿電狀態，接著是 6 秒的斷電狀態**，無限循環。
        
    - my_robot_interfaces 的 `CMakeLists.txt`：**不需要逗號。**
        
        ```cmake
        cmake_minimum_required(VERSION 3.8)
        project(my_robot_interfaces)
        
        if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
          add_compile_options(-Wall -Wextra -Wpedantic)
        endif()
        
        # find dependencies
        find_package(ament_cmake REQUIRED)
        find_package(rosidl_default_generators REQUIRED)
        
        set(msg_files
          "msg/HardwareStatus.msg"
          "msg/LedStateArray.msg"
        )
        
        set(srv_files
          "srv/ComputeRectangleArea.srv"
          "srv/SetLed.srv"
        )
        rosidl_generate_interfaces(${PROJECT_NAME}
          ${msg_files}
          ${srv_files}
        )
        
        ament_package()
        ```

    ---
    
    - python answer
        - `battery.py`
            
            ```python
            #!/usr/bin/env python3
            import rclpy
            from rclpy.node import Node
            from my_robot_interfaces.srv import SetLed  # Import the custom SetLed service
            
            class BatteryNode(Node):
                def __init__(self):
                    super().__init__("battery_client")
                    
                    self.battery_state = True  # True 表示滿電, False 表示斷電
            
                    self.led_client = self.create_client(SetLed, "set_led") 
                    
                    self.start_time = self.get_current_time_seconds()
                    self.last_time_battery_state_changed_ = self.start_time
                    
                    self.check_battery_state()
            
                    self.timer = self.create_timer(1.0, self.check_battery_state)
                
                def get_current_time_seconds(self):
                    secs, nsecs = self.get_clock().now().seconds_nanoseconds()
                    return secs + nsecs / 1_000_000_000.0
                    
                def check_battery_state(self):
                    
                    elapsed_time = self.get_current_time_seconds() - self.last_time_battery_state_changed_
                    
                    self.get_logger().info(str(int(elapsed_time))) # check time
            
                    if int(elapsed_time) % 10 < 4:
                        self.toggle_battery_state_to_full()
            
                        # self.get_logger().info("Full")
            
                    else:
                        self.toggle_battery_state_to_empty()
            
                        # self.get_logger().info("Empty")
            
                # 1. Full
                def toggle_battery_state_to_full(self):
            
                    # Wait until the LED service is available
                    while not self.led_client.wait_for_service(1.0):
                        self.get_logger().warn("Full: Waiting for Server to light LED Panel...")

                    # Prepare the service request
                    led_request = SetLed.Request()
                    led_request.led_number = 3                      # Control the 3rd LED
                    led_request.battery_state = self.battery_state  # Set the battery state as a boolean
                    
                    # Send the request to the LED panel
                    self.led_client.call_async(led_request)
                    self.get_logger().info("電池滿電，關閉 LED 3")
            
                # 2. Empty
                def toggle_battery_state_to_empty(self):
            
                    # Wait until the LED service is available
                    while not self.led_client.wait_for_service(1.0):
                        self.get_logger().warn("Empty: Waiting for Server to light LED Panel...")
                    
                    # Prepare the service request
                    led_request = SetLed.Request()
                    led_request.led_number = 3                      # Control the 3rd LED
                    led_request.battery_state = self.battery_state  # Set the battery state as a boolean
                    
                    # Send the request to the LED panel
                    self.led_client.call_async(led_request)
                    self.get_logger().info("電池斷電，開啟 LED 3")

            def main(args=None):
                rclpy.init(args=args)
                node = BatteryNode()
                rclpy.spin(node)
                rclpy.shutdown()
            
            if __name__ == "__main__":
                main()
            
            ```
            
            1. server and publisher
        - `led_panel.py`
            
            ```python
            #!/usr/bin/env python3
            import rclpy
            from rclpy.node import Node
            from my_robot_interfaces.srv import SetLed 
            from my_robot_interfaces.msg import LedStateArray
            
            class LedPanelNode(Node):
                def __init__(self):
                    super().__init__("led_panel_server")
            
                    # 1. Server
                    self.server_ = self.create_service(
                        SetLed, "set_led", self.callback_set_led)  # Service name: set_led
                    
                    self.get_logger().info("Lighting Server has been started")
            
                    # 2. Publisher
                    self.led_state_publisher = self.create_publisher(LedStateArray, "led_states", 10)
            
                    # 3. LED 狀態
                    self.led_states = [0, 0, 0]
            
                    # 4. 定時器，每隔 1 秒自動發布 LED 狀態
                    self.timer_ = self.create_timer(1.0, self.publish_led_states) #
                    
                def callback_set_led(self, request, response):
                    
                    if 1 <= request.led_number <= len(self.led_states):
                        led_index = request.led_number - 1
                        self.led_states[led_index] = 1 if request.battery_state else 0
            
                        # 發布更新後的 LED 狀態
                        self.publish_led_states()
            
                        response.success = True
                        self.get_logger().info(f"設定 LED {request.led_number} 狀態為: {'開啟' if request.battery_state else '關閉'}")
                    else:
                        # 無效的 LED 編號，回傳失敗
                        response.success = False
                        self.get_logger().warn(f"無效的 LED 編號: {request.led_number}")
            
                    return response
            
                def publish_led_states(self):
                    
                    led_msg = LedStateArray()
                    led_msg.led_states = self.led_states
                    
                    self.led_state_publisher.publish(led_msg)
                    self.get_logger().info(f"發布 LED 狀態: {self.led_states}")
            
            def main(args=None):
                rclpy.init(args=args)
                node = LedPanelNode()
                rclpy.spin(node)
                rclpy.shutdown()
            
            if __name__ == "__main__":
                main()
            
            ```
            
    - C++ answer
        - `battery.cpp`
            
            ```cpp
            // custom srv
            #include "rclcpp/rclcpp.hpp"
            #include "my_robot_interfaces/srv/set_led.hpp"
            
            class BatteryNode : public rclcpp::Node
            {
            public:
                BatteryNode() : Node("battery_client")
                {   
                   
                    // 1. create client
                    led_client_ = this->create_client<my_robot_interfaces::srv::SetLed>("set_led");
                    
                    if (!led_client_) {
                        RCLCPP_ERROR(this->get_logger(), "Failed to create LED client");
                    } else {
                        RCLCPP_INFO(this->get_logger(), "LED client created successfully");
                    }
                     
                    //2.  設定初始時間
                    last_time_battery_state_changed_ = getCurrentTimeSeconds();
            
                    // 初始檢查電池狀態
                    checkBatteryState();
            
                    // 建立定時器，每秒檢查一次電池狀態
                    timer_ = create_wall_timer(std::chrono::seconds(1), std::bind(&BatteryNode::checkBatteryState, this));

                }

                double getCurrentTimeSeconds()
                {
                    return this->get_clock()->now().seconds();
                }
            
                void checkBatteryState()
                {
                    
                    double elapsed_time = getCurrentTimeSeconds() - last_time_battery_state_changed_;
            
                    // 記錄經過的秒數
                    RCLCPP_INFO(this->get_logger(), "Elapsed time: %d", static_cast<int>(elapsed_time));
            
                    // 決定是否切換到「滿電」或「斷電」狀態
                    if (static_cast<int>(elapsed_time) % 10 < 4) 
                    {
                        toggleBatteryStateToFull();
                    } 
                    else 
                    {
                        toggleBatteryStateToEmpty();
                    }
                }
                // 1 . Full
                void toggleBatteryStateToFull()
                {   
                    // a. Wait until the LED service becomes available
                    if (!led_client_->wait_for_service(std::chrono::seconds(1))) {
                        RCLCPP_WARN(this->get_logger(), "Empty: LED service not available, skipping this request...");
                        return;
                    }
            
                    // b. Prepare the service request
                    auto request = std::make_shared<my_robot_interfaces::srv::SetLed::Request>();
                    request->led_number = 3;
                    request->battery_state = true;  
                    
                    // c. Send the asynchronous service request to the LED panel
                    led_client_->async_send_request(request);
                    RCLCPP_INFO(this->get_logger(), "電池滿電，關閉 LED 3");
                }
            
                // 2. Empty
                void toggleBatteryStateToEmpty()
                {   
                    // a. Wait until the LED service becomes available
                    if (!led_client_->wait_for_service(std::chrono::seconds(1))) {
                        RCLCPP_WARN(this->get_logger(), "Empty: LED service not available, skipping this request...");
                        return;
                    }
                    
                    // b. Prepare the service request
                    auto request = std::make_shared<my_robot_interfaces::srv::SetLed::Request>();
                    request->led_number = 3;
                    request->battery_state = false;  
                    
                    // c. Send the asynchronous service request to the LED panel
                    led_client_->async_send_request(request);
                    RCLCPP_INFO(this->get_logger(), "電池沒電，開啟 LED 3");
                }
            
            private:
                rclcpp::Client<my_robot_interfaces::srv::SetLed>::SharedPtr led_client_;
                rclcpp::TimerBase::SharedPtr timer_;
                double last_time_battery_state_changed_;
            };
            
            int main(int argc, char **argv)
            {
                rclcpp::init(argc, argv);
                auto node = std::make_shared<BatteryNode>();
                rclcpp::spin(node);
                rclcpp::shutdown();
                return 0;
            }
            
            ```
            
        - `led_panel.cpp`
            
            ```cpp
            #include "rclcpp/rclcpp.hpp"
            #include "my_robot_interfaces/srv/set_led.hpp"
            #include "my_robot_interfaces/msg/led_state_array.hpp" 
            
            using std::placeholders::_1;
            using std::placeholders::_2;
            
            class LedPanelNode : public rclcpp::Node
            {
            public:
                LedPanelNode() : Node("led_panel_server"), led_states_{0, 0, 0}  // 初始化三個 LED 狀態為關閉
                {
                    // 1. 建立服務
                    led_server_ = this->create_service<my_robot_interfaces::srv::SetLed>(
                        "set_led",
                        std::bind(&LedPanelNode::callbackSetLed, this, _1, _2));
                        
                    RCLCPP_INFO(this->get_logger(), "Lighting LED Server has been started.");
            
                    // 2. 建立發布器
                    led_state_publisher_ = this->create_publisher<my_robot_interfaces::msg::LedStateArray>("led_panel_state", 10);
                    
                    // 3. 設置定時器，每 500 毫秒發布一次 LED 狀態
                    timer_ = this->create_wall_timer(
                        std::chrono::milliseconds(500), 
                        std::bind(&LedPanelNode::publishLedStates, this)
                    );
                }
            
            private:
                // 1. 服務回調函數
                void callbackSetLed(const my_robot_interfaces::srv::SetLed::Request::SharedPtr request,
                                    const my_robot_interfaces::srv::SetLed::Response::SharedPtr response)
                {
                    // 檢查 LED 編號是否有效
                    if (request->led_number >= 1 && request->led_number <= static_cast<int>(led_states_.size())) {
                        int led_index = request->led_number - 1;
                        led_states_[led_index] = request->battery_state ? 1 : 0;  // 設置 LED 狀態為開啟或關閉
            
                        // 發布更新後的 LED 狀態
                        publishLedStates();
            
                        response->success = true;
                        RCLCPP_INFO(this->get_logger(), "設定 LED %ld 狀態為: %s", request->led_number,
                                    request->battery_state ? "開啟" : "關閉");
                    } else {
                        // 若 LED 編號無效，返回失敗
                        response->success = false;
                        RCLCPP_WARN(this->get_logger(), "無效的 LED 編號: %ld", request->led_number);
                    }
                }
            
                // 2. 發布器函數
                void publishLedStates()
                {
                    // 構建 LedStateArray 消息並發布 LED 狀態
                    auto led_msg = my_robot_interfaces::msg::LedStateArray();
                    led_msg.led_states = led_states_;  // 設置 LED 狀態的數據
                    led_state_publisher_->publish(led_msg);
                    
                    RCLCPP_INFO(this->get_logger(), "發布 LED 狀態: [%ld, %ld, %ld]", led_states_[0], led_states_[1], led_states_[2]);
                }
            
                // 成員變數
                rclcpp::Service<my_robot_interfaces::srv::SetLed>::SharedPtr led_server_;
                rclcpp::Publisher<my_robot_interfaces::msg::LedStateArray>::SharedPtr led_state_publisher_;
                rclcpp::TimerBase::SharedPtr timer_;
                std::vector<int64_t> led_states_;  // 用來儲存每個 LED 的狀態
            };
            
            int main(int argc, char **argv)
            {
                rclcpp::init(argc, argv);
                auto node = std::make_shared<LedPanelNode>();
                rclcpp::spin(node);
                rclcpp::shutdown();
                return 0;
            }
            
            ```
            
        - 程式細節還是需要GPT協助除錯~
