---
title: "Topics 單向的通訊機制"
description: "Publisher 與 Subscriber 的 Python、C++ 寫法"
---

- 以訊息（Message, `msg`）傳輸

```mermaid
flowchart LR
    P1([publisher 1]) --> T1["topic 98.7"]
    P2([publisher 2]) --> T1
    P2 --> T2["topic 101.3"]
    T1 --> S1([手機 subscriber])
    T1 --> S2([收音機 subscriber])
    T2 --> S3([車子 subscriber])
    S3 -- 同時是 publisher --> T3["topic car_location"]
    T3 -- 經緯度 --> S4([電腦 subscriber])
```

## Python Version

- 1\. publisher: `robot_news_station.py`
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    from rclpy.node import Node
    from example_interfaces.msg import String
    
    class RobotNewsStationNode(Node):
        def __init__(self):
            super().__init__("robot_news_station")
            self.robot_name = "POPOO"
            self.publisher_ = self.create_publisher(String, "robot_news", 10)
            self.timer_ = self.create_timer(0.5, self.publish_news)
            self.get_logger().info("Robot News Station has been started")
    
        def publish_news(self):
            msg = String()
            msg.data = "Hello" + str(self.robot_name)
            self.publisher_.publish(msg)
    
    def main(args=None):
        rclpy.init(args=args)
        node = RobotNewsStationNode()
        rclpy.spin(node)
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    ```
    
    ---
    
    ```python
    self.publisher_ = self.create_publisher(String, "robot_news", 10)
    ```
    
    - `create_publisher` 是 ROS 2 中用來創建一個 Publisher（發佈者）的方法。
    - 第一個參數 `String` 是訊息的類型，這裡使用 `example_interfaces` 提供的 `String` 訊息類型。
    - 第二個參數 `"robot_news"` 是 Topic 的名稱，也就是說這個發佈者會將訊息發佈到一個名為 `"robot_news"` 的 Topic 上。
    - 第三個參數 `10` 是佇列的大小，表示這個 Topic 的訊息緩衝區可以儲存 10 條訊息。(default)
    
- 2\. subscriber: `smartphone.py`
    
    ```python
    import rclpy
    from rclpy.node import Node
    from example_interfaces.msg import String
    
    # subscriber
    class SmartphoneNode(Node): 
        def __init__(self):
            super().__init__("node_name") 
            
            self.subscription_ = self.create_subscription(
                String, "robot_news", self.callback_robot_news, 10)
            
            self.get_logger().info("Smartphone has been started")
    
        def callback_robot_news(self, msg):
            self.get_logger().info("Received message: " + msg.data)
     
    def main(args=None):
        rclpy.init(args=args)
        node = SmartphoneNode() 
        rclpy.spin(node)
        rclpy.shutdown()

    if __name__ == "__main__":
        main()
    ```

## C++ Version

- 1\. publisher : `robot_news_station.cpp`
    - 執行node的過程直接看Udemy教學影片!
    
    ```cpp
        #include "rclcpp/rclcpp.hpp"
        #include "example_interfaces/msg/string.hpp"
         
        class RobotNewsStationNode : public rclcpp::Node 
        {
        public:
            RobotNewsStationNode() : Node("robot_news_station") , robot_name_("POPOO") 
            {
                // 2. Setting the publisher_ to send messages to the topic called "robot_news"
                //    with the message type example_interfaces::msg::String.
                publisher_ = this->create_publisher<example_interfaces::msg::String>("robot_news", 10);
                
                timer_ = this->create_wall_timer(
                    std::chrono::milliseconds(500), 
                    std::bind(&RobotNewsStationNode::publish_news, this)
                );
    
                RCLCPP_INFO(this->get_logger(), "Robot News Station has been started");
            }   

        private:
            void publish_news() {
    
                // 4. Create a message of type example_interfaces::msg::String
                auto message = example_interfaces::msg::String();
                message.data = "Hello " + robot_name_ + std::string(" from the Robot News Station.");
                publisher_->publish(message);
            
            }
            // Private member variables
    
            // 1. Initializate publisher
            rclcpp::Publisher<example_interfaces::msg::String>::SharedPtr publisher_;
            std::string robot_name_; 
             rclcpp::TimerBase::SharedPtr timer_; 
            
        };
         
        int main(int argc, char **argv)
        {
            rclcpp::init(argc, argv);
            auto node = std::make_shared<RobotNewsStationNode>();
            rclcpp::spin(node);
            rclcpp::shutdown();
            return 0;
        }
    ```
    
- 2\. subscriber: `smartphone.cpp`
    
    ```cpp
    
    #include "rclcpp/rclcpp.hpp"
    #include "example_interfaces/msg/string.hpp"
    
    class SmartphoneNode : public rclcpp::Node {
    public:
        SmartphoneNode() : Node("smartphone_node") {
            // Create a subscriber for the "robot_news" topic
            // The message type is example_interfaces::msg::String
            // The callback function is callback_robot_news
            // Queue size is set to 10 for the subscription
            subscription_ = this->create_subscription<example_interfaces::msg::String>(
                "robot_news", 10, 
                std::bind(&SmartphoneNode::callback_robot_news, this, std::placeholders::_1)
            );
    
            // Log a message indicating that the Smartphone node has been started
            RCLCPP_INFO(this->get_logger(), "Smartphone has been started");
        }
    
    private:
        // Callback function to handle incoming messages on the "robot_news" topic
        void callback_robot_news(const example_interfaces::msg::String::SharedPtr msg) {
            // Log the received message content
            RCLCPP_INFO(this->get_logger(), "Received message: '%s'", msg->data.c_str());
        }
    
        // Subscriber object to listen to messages on the "robot_news" topic
        rclcpp::Subscription<example_interfaces::msg::String>::SharedPtr subscription_;
    };
    
    int main(int argc, char **argv) {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<SmartphoneNode>();
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    ```
    
    ---
    
    ```cpp
    subscription_ = this->create_subscription<example_interfaces::msg::String>(
        "robot_news", 10, std::bind(&SmartphoneNode::callback_robot_news, this, std::placeholders::_1)
    );
    
    ```
    
    - **`&SmartphoneNode::callback_robot_news`**：
        - 指定要綁定的成員函數。在此例中，`callback_robot_news` 是 `SmartphoneNode` 類別中的成員函數，因此用 `&SmartphoneNode::callback_robot_news` 來指定。
        - `&` 表示我們引用的是這個成員函數的地址。
    - **`this`**：
        - 因為 `callback_robot_news` 是非靜態成員函數，所以它需要一個 `SmartphoneNode` 類別的實例來調用。
        - `this` 指的是當前類別的實例，因此這裡的 `this` 用於調用 `callback_robot_news`。
    - **`std::placeholders::_1`**：
        - `std::placeholders::_1` 是一個「佔位符」，用來表示傳遞給可調用對象的第一個參數。
        - 在這裡，它對應於訂閱者回調收到的訊息，這個訊息是一個 `std::shared_ptr<example_interfaces::msg::String>` 對象。
        - 如果 `callback_robot_news` 有更多的參數，您可以使用 `std::placeholders::_2`、`std::placeholders::_3` 等來表示每個參數的位置。
