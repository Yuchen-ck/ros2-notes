---
title: "Services 雙向的通訊機制"
description: "Service Server 與 Client 的 Python、C++ 寫法"
---

- `request(client)` ↔️  `response(server)`

```mermaid
flowchart LR
    B([Battery node<br/>Client]) -- "Request：LED 3 號，on" --> S[[set_led service]]
    S --> L([LED panel node<br/>Server])
    L -- "Response：success = true" --> S
    S --> B
```

- `Server` and `Client` : 雙向
    
    ```mermaid
    sequenceDiagram
        participant 客戶端
        participant 伺服器
        
        客戶端->>伺服器: 發送請求 (Request)
        伺服器-->>客戶端: 處理後返回結果 (Response)
    ```

## Python Version

- 1\. server
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    from rclpy.node import Node
    from example_interfaces.srv import AddTwoInts
    
    class AddTwoIntsServerNode(Node):
        def __init__(self):
            super().__init__("add_two_ints_server")
            self.server_ = self.create_service(
                AddTwoInts, "add_two_ints", self.callback_add_two_ints
            )
            self.get_logger().info("Add Two Ints Service has been started")
    
        def callback_add_two_ints(self, request, response):
            response.sum = request.a + request.b
            self.get_logger().info(
                f"Received request: {request.a} + {request.b} = {response.sum}"
            )
            return response
    
    def main(args=None):
        rclpy.init(args=args)
        node = AddTwoIntsServerNode()
        rclpy.spin(node)
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    ```
    
- 2\. client
    - NO `OOP`
        
        ```python
        #!/usr/bin/env python3
        import rclpy
        from rclpy.node import Node
        from example_interfaces.srv import AddTwoInts
        
        def main(args=None):
            rclpy.init(args=args)
            node = Node("add_two_ints_no_oop")  # 建立一個 ROS 2 節點
        
            # 創建一個客戶端用於請求 AddTwoInts 服務
            client = node.create_client(AddTwoInts, "add_two_ints")
        
            # 檢查服務是否可用，若不可用則持續等待並顯示訊息
            while not client.wait_for_service(1.0):
                node.get_logger().warn("Waiting for Server Add Two Ints...")
        
            # 構建服務請求並指定兩個整數值
            request = AddTwoInts.Request()
            request.a = 3  # 設定第一個整數為 3
            request.b = 8  # 設定第二個整數為 8
        
            # 非同步發送請求
            future = client.call_async(request)
        
            # 等待直到服務返回結果
            rclpy.spin_until_future_complete(node, future)
        
            try:
                # 取得服務回應結果
                response = future.result()
                node.get_logger().info(str(request.a) + "+" + str(request.b) + "=" + str(response.sum))
            except Exception as e:
                node.get_logger().error(f"Service call failed: {e}")
        
            # 關閉節點
            rclpy.shutdown()
        
        if __name__ == "__main__":
        	main()
        ```
        
        - 使用 `rclpy.spin_until_future_complete(node, future)`的原因:
            
            等到服務呼叫的結果完成後，再繼續執行!
            
            1. **等待服務回應**：等待服務端處理完請求並返回回應。
            2. **一次性請求**：當服務請求完成後，程式會退出，而不會進入持續的事件循環，這在單次請求的情境下非常合適。
            3. **簡化程式流程**：在獲取回應後不需要保持節點運行。
    - `OOP` [Template]
        
        ```python
        #!/usr/bin/env python3
        import rclpy
        from rclpy.node import Node
        from functools import partial
        from example_interfaces.srv import AddTwoInts
        
        class AddTwoIntsClientNode(Node):
            def __init__(self):
                super().__init__("add_two_ints_client_oop")
                
                # Create the service client during initialization and check if the server is available
                # Avoid rebuilding again
                self.client = self.create_client(AddTwoInts, "add_two_ints")
                
                while not self.client.wait_for_service(1.0):
                    self.get_logger().warn("Waiting for Server Add Two Ints...")
                
                # Send multiple requests
                self.call_add_two_ints_server(6, 7)
                self.call_add_two_ints_server(3, 1)
                self.call_add_two_ints_server(5, 2)
        
            def call_add_two_ints_server(self, a, b):
                # Construct the service request
                request = AddTwoInts.Request()
                request.a = a
                request.b = b
        
                # Send the request asynchronously and attach a callback
                future = self.client.call_async(request)
                
                future.add_done_callback(partial(self.callback_call_add_two_ints, a=a, b=b))
        
            def callback_call_add_two_ints(self, future, a, b):
                try:
                    response = future.result()
                    self.get_logger().info(f"{a} + {b} = {response.sum}")
                except Exception as e:
                    self.get_logger().error(f"Service call failed: {e}")
        
        def main(args=None):
            rclpy.init(args=args)
            node = AddTwoIntsClientNode()
            rclpy.spin(node)
            rclpy.shutdown()
        
        if __name__ == "__main__":
            main()
        
        ```

---

## C++ Version

- 1\. server
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "example_interfaces/srv/add_two_ints.hpp"
    
    class AddTwoIntsServerNode : public rclcpp::Node {
    public:
        AddTwoIntsServerNode() : Node("add_two_ints_server") {
            
            // 1. Create the server.
            server_ = this->create_service<example_interfaces::srv::AddTwoInts>(
                "add_two_ints",
                std::bind(&AddTwoIntsServerNode::callback_add_two_ints, this, std::placeholders::_1, std::placeholders::_2)
            );
            RCLCPP_INFO(this->get_logger(), "Add Two Ints Service has been started");
        
        }
    
    private:
        // 2. Callback function 
        //    that will be called when a request is received.
        
        void callback_add_two_ints(
            const std::shared_ptr<example_interfaces::srv::AddTwoInts::Request> request,
            std::shared_ptr<example_interfaces::srv::AddTwoInts::Response> response
        ) {
            // Calculate the sum of the two integers in the request
            response->sum = request->a + request->b;
            
            // C++ NO NEED THE RETURN VALUE!
    
            // Log the result
            RCLCPP_INFO(this->get_logger(), "Received request: %d + %d = %d", request->a, request->b, response->sum);
        }
    
        // Private member variable for the service server
        rclcpp::Service<example_interfaces::srv::AddTwoInts>::SharedPtr server_;
    };
    
    int main(int argc, char **argv) {
        rclcpp::init(argc, argv);
    
        // Create the AddTwoIntsServerNode and spin it
        auto node = std::make_shared<AddTwoIntsServerNode>();
        rclcpp::spin(node);
    
        // Shutdown the ROS 2 system
        rclcpp::shutdown();
        return 0;
    }
    ```
    
- 2\. client
    - simple
        - humble version: remove executor
        
        ```cpp
        #include "rclcpp/rclcpp.hpp"
        #include "example_interfaces/srv/add_two_ints.hpp"
        
        int main(int argc, char **argv)
        {
            // 初始化 ROS 2 客戶端
            rclcpp::init(argc, argv);
            
            // 建立一個名為 "add_two_ints_client_no_oop" 的節點
            auto node = std::make_shared<rclcpp::Node>("add_two_ints_client_no_oop");
        
            // 創建一個客戶端來請求 AddTwoInts 服務，服務名稱為 "add_two_ints"
            auto client = node->create_client<example_interfaces::srv::AddTwoInts>("add_two_ints");
        
            // 等待服務可用，每秒檢查一次
            while (!client->wait_for_service(std::chrono::seconds(1)))
            {
                RCLCPP_WARN(node->get_logger(), "等待伺服器啟動中...");
            }
        
            // 構建服務請求，並設定兩個整數值
            auto request = std::make_shared<example_interfaces::srv::AddTwoInts::Request>();
            request->a = 3;  // 設定第一個整數為 3
            request->b = 8;  // 設定第二個整數為 8
        
            // 非同步發送服務請求
            auto future = client->async_send_request(request);
            
            // 等待服務的結果
            if (rclcpp::spin_until_future_complete(node, future) == rclcpp::FutureReturnCode::SUCCESS)
            {
                // 成功收到回應後，取得結果並顯示計算結果
                RCLCPP_INFO(node->get_logger(), "%ld + %ld = %ld", request->a, request->b, future.get()->sum);
            }
            else
            {
                // 如果呼叫服務時發生錯誤，顯示錯誤訊息
                RCLCPP_ERROR(node->get_logger(), "呼叫服務時發生錯誤");
            }
        
            // 關閉 ROS 2 客戶端
            rclcpp::shutdown();
            return 0;
        }
        
        ```
        
    - `OOP` Version
        
        ```cpp
        #include "rclcpp/rclcpp.hpp"
        #include "example_interfaces/srv/add_two_ints.hpp"
        
        class AddTwoIntsClientNode : public rclcpp::Node
        {
        public:
            AddTwoIntsClientNode() : Node("add_two_ints_client")
            {   
                /*The reason for using threads : 若將 callAddTwoIntsService 直接在主線程中運行，當 future.get() 阻塞等待服務回應時，主線程的其他任務將無法進行。*/
                
                // 1+4
                threads_.push_back(std::thread(std::bind(&AddTwoIntsClientNode::callAddTwoIntsService, this, 1, 4)));
                
                // 4+5
                threads_.push_back(std::thread(std::bind(&AddTwoIntsClientNode::callAddTwoIntsService, this, 4, 5)));
                
            }
        
            void callAddTwoIntsService(int a, int b)
            {   
                // 1. create client
                auto client = this->create_client<example_interfaces::srv::AddTwoInts>("add_two_ints");
                
                // 2. wait the "add_two_ints" service
                while (!client->wait_for_service(std::chrono::seconds(1)))
                {
                    RCLCPP_WARN(this->get_logger(), "Waiting for the server to be up...");
                }
        
                // 3. create request and send it
                auto request = std::make_shared<example_interfaces::srv::AddTwoInts::Request>();
                request->a = a;
                request->b = b;
        
                auto future = client->async_send_request(request);
        
                try
                {
                    //4. Wait for the server
                    auto response = future.get();
                    
                    // 5. handle the response.
                    RCLCPP_INFO(this->get_logger(), "%ld + %ld = %ld", a, b, response->sum);
                }
                catch (const std::exception &e)
                {
                    RCLCPP_ERROR(this->get_logger(), "Service call failed");
                }
            }
        
        private:
            std::vector<std::thread> threads_;
        };
        
        int main(int argc, char **argv)
        {
            rclcpp::init(argc, argv);
            auto node = std::make_shared<AddTwoIntsClientNode>();
            rclcpp::spin(node);
            rclcpp::shutdown();
            return 0;
        }
        
        ```

---

### Homework: **學習怎麼用ROS2 Humble所提供的Package!**

- 題目
    
    ```mermaid
    flowchart LR
        P([number_publisher]) -- Int64 --> N["/number"]
        N --> C([number_counter])
        C -- Int64 --> K["/number_count"]
        X([命令列或自訂 client]) -- SetBool --> R[["/reset_number_count"]]
        R --> C
    ```
    
    替計數器加上歸零的功能：
    
    - 在 `number_counter` node 裡建立一個 service server。
    - Service 名稱：`/reset_number_count`
    - Service 型別：`example_interfaces/srv/SetBool`，先用 `ros2 interface show` 查看欄位。
    - 收到 request 時檢查布林值，若為 true 就把計數器歸零。
    
    完成後直接用命令列呼叫，Python 與 C++ 各做一次。

- `from example_interfaces.srv import SetBool`
1. 指令查詢用法
    
    ```bash
    ros2 interface show example_interfaces/srv/SetBool
    ```
    
    ![終端機顯示 example_interfaces/srv/SetBool 的欄位](../../../assets/communication/services/setbool-interface.png)
    
2. 增加server in python → `1111: 完成c++!!!`
    - python version
        
        ```python
        import rclpy
        from rclpy.node import Node
        from example_interfaces.msg import Int64
        from example_interfaces.srv import SetBool
        
        # 1. subscriber ->  2. publisher : NO NEED TIMER !!!
        
        class NumberCounter(Node): 
            def __init__(self):
                super().__init__("number_counter") 
                
                # 1. subscriber
                self.subscription_ = self.create_subscription(
                    Int64, "number", self.callback_numbers, 10)
        
                # 2. publisher
                self.publisher_ = self.create_publisher(Int64, "number_count", 10)

                # 3. server
                self.server_ = self.create_service(SetBool, "reset_number_count", self.callback_reset_number)
        
                self.counter = 0
                self.get_logger().info("NumberCounter node has been started")
               
            def callback_numbers(self, msg):
                new_msg = Int64()
                self.counter += 2
                new_msg.data = msg.data + self.counter 
                self.publisher_.publish(new_msg)
                
                self.get_logger().info(f"Published updated count: {new_msg.data}")
            
            def callback_reset_number(self ,request, response):
                if request.data == True:
                    self.counter = 0
                    response.success = True
                    response.message = "Counter reset to zero."
                else:
                    response.success = False
                    response.message = "Reset request denied."
                
                self.get_logger().info(f"Service call: reset_counter -> {response.message}")
                
                return response

        def main(args=None):
            rclpy.init(args=args)
            node = NumberCounter() 
            rclpy.spin(node)
            rclpy.shutdown()

        if __name__ == "__main__":
            main()
        
        ```
        
    - C++ version
        - C++是箭頭，不是點。
        
        ```cpp
        #include "rclcpp/rclcpp.hpp"
        #include "example_interfaces/msg/int64.hpp"
        #include "example_interfaces/srv/set_bool.hpp"
        
        class NumberCounterNode : public rclcpp::Node {
        public:
            NumberCounterNode() : Node("number_counter"), counter_(0) {
                // 1. Subscriber
                subscription_ = this->create_subscription<example_interfaces::msg::Int64>(
                    "number", 10, std::bind(&NumberCounterNode::callback_numbers, this, std::placeholders::_1));
                    
                // 2. Publisher
                publisher_ = this->create_publisher<example_interfaces::msg::Int64>("number_count", 10);
        
                // 3. Service Server
                server_ = this->create_service<example_interfaces::srv::SetBool>(
                    "reset_number_count", std::bind(&NumberCounterNode::reset_counter, this, std::placeholders::_1, std::placeholders::_2));
        
                RCLCPP_INFO(this->get_logger(), "Number Counter and reset service have been started");
            }
        
        private:
            void callback_numbers(const example_interfaces::msg::Int64::SharedPtr msg) {
                auto new_msg = example_interfaces::msg::Int64();
                counter_ += 2;
                new_msg.data = msg->data + counter_;
                publisher_->publish(new_msg);
        
                RCLCPP_INFO(this->get_logger(), "Published updated count: %ld", new_msg.data);
            }
        
            void reset_counter(const std::shared_ptr<example_interfaces::srv::SetBool::Request> request,
                               std::shared_ptr<example_interfaces::srv::SetBool::Response> response) {
                if (request->data) {
                    counter_ = 0;
                    response->success = true;
                    response->message = "Counter reset to zero.";
                } else {
                    response->success = false;
                    response->message = "Reset request denied.";
                }
        
                RCLCPP_INFO(this->get_logger(), "%s", response->message.c_str());
            }
        
            int counter_;
            rclcpp::Subscription<example_interfaces::msg::Int64>::SharedPtr subscription_;
            rclcpp::Publisher<example_interfaces::msg::Int64>::SharedPtr publisher_;
            rclcpp::Service<example_interfaces::srv::SetBool>::SharedPtr server_;
        };
        
        int main(int argc, char **argv) {
            rclcpp::init(argc, argv);
            auto node = std::make_shared<NumberCounterNode>();
            rclcpp::spin(node);
            rclcpp::shutdown();
            return 0;
        }
        
        ```

1. 呼叫`reset_number_count`服務的指令!
    
    ```bash
    ros2 service call /reset_number_count example_interfaces/srv/SetBool "{data: true}"
    ```
    
    - 執行結果
        
        ![呼叫 reset_number_count 後，計數器歸零的執行結果](../../../assets/communication/services/reset-counter-result.png)
