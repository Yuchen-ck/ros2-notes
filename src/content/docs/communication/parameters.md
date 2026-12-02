---
title: "Parameters 自定義指令的參數"
description: "宣告、設定與查詢 node 參數"
---

- Parameters 概念圖: No need to compile again!
    
    ```mermaid
    flowchart LR
        A["Camera driver（同一份程式）<br/>usb_device<br/>fps<br/>simulation_mode"]
        A -- run time --> B["camera_driver1<br/>/dev/ttyACM0<br/>30<br/>true"]
        A -- run time --> C["camera_driver2<br/>/dev/ttyACM1<br/>60<br/>false"]
    ```
    
    - To specific node

---

- 新增`firsr_number` parameter
    - Python
        
        ```python
        import rclpy
        from rclpy.node import Node
        from example_interfaces.msg import Int64
        
        # fisrt publisher
        
        class NumberPublisher(Node):
            def __init__(self):
                super().__init__("number_publisher") 
        
                # 1. declare param
                self.declare_parameter("init_number", 0)
                # 2. get param
                self.number_ = int(self.get_parameter("init_number").value)
                
                self.publisher_ = self.create_publisher(Int64, "number", 10)  # Topic name is called "number".
                self.timer_ = self.create_timer(0.5, self.publish_fixed_number)
                self.get_logger().info("First number Publisher  has been started")
        
            def publish_fixed_number(self):
                msg = Int64()
                msg.data = self.number_
                self.publisher_.publish(msg)
         
        def main(args=None):
            rclpy.init(args=args)
            node = NumberPublisher() 
            rclpy.spin(node)
            rclpy.shutdown()
         
        if __name__ == "__main__":
            main()
        import rclpy
        from rclpy.node import Node
        from example_interfaces.msg import Int64
        
        # fisrt publicher
        
        class NumberPublisher(Node):
            def __init__(self):
                super().__init__("number_publisher") 
        
                # custom param
                self.declare_parameter("init_number")
        
                self.number_ = 0 
                self.publisher_ = self.create_publisher(Int64, "number", 10)  # Topic name is called "number".
                self.timer_ = self.create_timer(0.5, self.publish_fixed_number)
                self.get_logger().info("First number Publisher  has been started")
        
            def publish_fixed_number(self):
                msg = Int64()
                msg.data = self.number_
                self.publisher_.publish(msg)
         
        def main(args=None):
            rclpy.init(args=args)
            node = NumberPublisher() 
            rclpy.spin(node)
            rclpy.shutdown()
         
        if __name__ == "__main__":
            main()
        
        ```

    ⭐ 設定參數值
    
    ```bash
    ros2 run my_py_pkg number_publisher --ros-args -p number_to_publish:=5 -p publish_frequency:=2.0
    ```
    
    - C++
        
        ```cpp
        #include "rclcpp/rclcpp.hpp"
        #include "example_interfaces/msg/int64.hpp"
            
        class NumberPublisherNode : public rclcpp::Node 
        {
        public:
            NumberPublisherNode() : Node("number_publisher")
            {
                //1. declare param
                this->declare_parameter<int>("init_number", 0);
                this->declare_parameter<double>("publish_frequency", 1.0);
        
                //2. get param
                this->get_parameter("init_number", number_);
                this->get_parameter("publish_frequency", publish_frequency_);
        
                if (publish_frequency_ <= 0) {
                    RCLCPP_WARN(this->get_logger(), "Publish frequency must be greater than zero. Setting to 1.0 Hz.");
                    publish_frequency_ = 1.0;
                }
        
                publisher_ = this->create_publisher<example_interfaces::msg::Int64>("number", 10); //Topic is called "robot_news"
                
                timer_ = this->create_wall_timer(
                    std::chrono::milliseconds(500), 
                    std::bind(&NumberPublisherNode::publish_news, this)
                );
        
                RCLCPP_INFO(this->get_logger(), "Number Publisher has been started");
            }   

        private:
            void publish_news() {
        
                auto message = example_interfaces::msg::Int64();
                message.data = number_;
                publisher_->publish(message);
            
            }
            // Private member variables
        
            // 1. Initializate publisher
            rclcpp::Publisher<example_interfaces::msg::Int64>::SharedPtr publisher_;
            std::string robot_name_; 
            rclcpp::TimerBase::SharedPtr timer_; 
        
            int number_;  // 記錄發布的數值
            double publish_frequency_;  // 記錄發布頻率
            
        };
            
        int main(int argc, char **argv)
        {
            rclcpp::init(argc, argv);
            auto node = std::make_shared<NumberPublisherNode>();
            rclcpp::spin(node);
            rclcpp::shutdown();
            return 0;
        }#include "rclcpp/rclcpp.hpp"
        #include "example_interfaces/msg/int64.hpp"
        
        class NumberPublisherNode : public rclcpp::Node
        {
        public:
            NumberPublisherNode() : Node("number_publisher")
            {
                // 1. 宣告自訂參數 "init_number"，並設置預設值為 0
                this->declare_parameter<int>("init_number", 0);
        
                // 2. 獲取參數值
                this->get_parameter("init_number", number_);  // 將 "init_number" 參數值賦值給 number_
        
                // 3. 建立 Publisher
                publisher_ = this->create_publisher<example_interfaces::msg::Int64>("number", 10);
        
                // 4. 建立定時器，並綁定回調函數
                timer_ = this->create_wall_timer(
                    std::chrono::milliseconds(500),
                    std::bind(&NumberPublisherNode::publish_number, this)
                );
        
                RCLCPP_INFO(this->get_logger(), "Number Publisher has been started with initial number: %d", number_);
            }
        
        private:
            void publish_number()
            {
                // 建立訊息物件並賦值
                auto msg = example_interfaces::msg::Int64();
                msg.data = number_;
        
                // 發布訊息
                publisher_->publish(msg);
                
                // 日誌輸出已發布的數字
                RCLCPP_INFO(this->get_logger(), "Published number: %d", number_);
        
                // 遞增 number_ 的值（可選）
                number_++;
            }
        
            // 私有成員變數
            rclcpp::Publisher<example_interfaces::msg::Int64>::SharedPtr publisher_;
            rclcpp::TimerBase::SharedPtr timer_;
            int number_;  // 儲存初始參數值的變數
        };
        
        int main(int argc, char **argv)
        {
            // 初始化 ROS 2
            rclcpp::init(argc, argv);
        
            // 創建並運行節點
            auto node = std::make_shared<NumberPublisherNode>();
            rclcpp::spin(node);
        
            // 關閉 ROS 2
            rclcpp::shutdown();
            return 0;
        }
        
        ```

    ⭐ 設定參數值
    
    ```bash
    ros2 run my_cpp_pkg number_publisher --ros-args -p init_number:=3 -p publish_frequency:6.0
    
    ros2 param get /number_publisher publish_frequency //查詢特定參數
    ```
    
- 查詢參數的指令
    
    ```bash
    ros2 param get /number_publisher init_number
    ```

---

- Homework - change the parameter
    - C++
        
        ```cpp
        // a. declare param
        this->declare_parameter<std::string>("robot_name", "POPOO");
        
        // b. get param
        this->get_parameter("robot_name", robot_name_);
        
        RCLCPP_INFO(this->get_logger(), "Hi, this is %s from the C++ Robot News Station.", robot_name_.c_str());
        ```
        
        ```bash
        ros2 run my_cpp_pkg robot_news_station --ros-args -p robot_name:="gogogo"
        ```
        
    - Python
        
        ```python
        # a. declare param
        self.declare_parameter("robot_name") #default value: 0
        
        # 2. get param
        self.robot_name  = str(self.get_parameter("robot_name").value)
        
        self.get_logger().info(f"Hello, {self.robot_name} Robot News Station has been started")
        ```
        
        ```bash
        ros2 run my_py_pkg robot_news_station --ros-args -p robot_name:="gogogo"
        ```
