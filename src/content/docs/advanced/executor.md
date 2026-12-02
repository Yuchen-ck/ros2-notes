---
title: "Executor 執行器"
description: "Single / Multi-Threaded Executor 與 Callback Group"
---

- 在 ROS 2 的環境中，**Executor（執行器）** 是用來管理和執行節點的回呼函數（callbacks），例如：
    1. **定時器回呼**（Timer Callbacks）
    2. **訂閱者回呼**（Subscriber Callbacks）
    3. **服務回呼**（Service Callbacks）
    4. **行動伺服器回呼**（Action Server Callbacks）

---

## Single-Threaded Executor:  依序執行

### **`SingleThreadedExecutor`**

```python
#!/usr/bin/env python3
import rclpy
from rclpy.node import Node
import time
from rclpy.executors import SingleThreadedExecutor

class Node1(Node):
    def __init__(self):
        super().__init__('node1')

        self.timer1 = self.create_timer(1.0, self.callback_timer1)
        self.timer2 = self.create_timer(1.0, self.callback_timer2)
        self.timer3 = self.create_timer(1.0, self.callback_timer3)

    def callback_timer1(self):
        time.sleep(2.0)
        self.get_logger().info("cb 1")

    def callback_timer2(self):
        time.sleep(2.0)
        self.get_logger().info("cb 2")

    def callback_timer3(self):
        time.sleep(2.0)
        self.get_logger().info("cb 3")

def main(args=None):
    rclpy.init(args=args)
    node1 = Node1()
    executor = SingleThreadedExecutor()
    executor.add_node(node1)
    try:
        executor.spin()
    finally:
        executor.shutdown()
        rclpy.shutdown()

if __name__ == '__main__':
    main()

```

- **為什麼使用 `SingleThreadedExecutor`：**
    - 單執行緒執行器確保所有回呼函數按順序執行。
    - 即使三個定時器的觸發時間相同（每秒一次），執行器會依序執行每個回呼，避免同時執行導致的資源爭用問題。
    - 三個定時器可依序執行(callback_timer1  ->  callback_timer2 -> callback_timer3)

---

## Multi-Threaded Executor: 可平行or依序執行

### `ReentrantCallbackGroup` : 平行處理

```python
import rclpy
from rclpy.node import Node
from rclpy.callback_groups import ReentrantCallbackGroup
from rclpy.executors import MultiThreadedExecutor
import time

class Node1(Node):
    def __init__(self):
        super().__init__('node1')
        self.cb_group_ = ReentrantCallbackGroup()
        self.timer1 = self.create_timer(1.0, self.callback_timer1, callback_group=self.cb_group_)
        self.timer2 = self.create_timer(1.0, self.callback_timer2, callback_group=self.cb_group_)
        self.timer3 = self.create_timer(1.0, self.callback_timer3, callback_group=self.cb_group_)

    def callback_timer1(self):
        time.sleep(2.0)
        self.get_logger().info("cb 1")

    def callback_timer2(self):
        time.sleep(2.0)
        self.get_logger().info("cb 2")

    def callback_timer3(self):
        time.sleep(2.0)
        self.get_logger().info("cb 3")

def main(args=None):
    rclpy.init(args=args)
    node1 = Node1()
    executor = MultiThreadedExecutor()
    executor.add_node(node1)
    try:
        executor.spin()
    finally:
        executor.shutdown()
        rclpy.shutdown()
        
if __name__ == '__main__':
    main()
```

- 同一組內的回呼函數可以被多個執行緒同時執行。
- : :  Action，讓以下幾個goal可以同時跑!
    - **`handle_goal_callback`**: Executed when a new goal is received.
    - **`handle_cancel_callback`**: Executed when a goal cancellation request is received.
    - **`handle_feedback_callback`**: Used to send feedback updates to the client during goal execution.
    - **`result_callback`**: Executed when a goal is completed, returning the final result to the client.

### `MutuallyExclusiveCallbackGroup` : 同組依序執行，不同組可平行

- 同一組內的回呼函數一次只會執行一個。
- 下面三個計時器各自放在不同組，搭配 `MultiThreadedExecutor`，所以彼此獨立，可以同時執行(平行)。

```python
#!/usr/bin/env python3
from rclpy.executors import MultiThreadedExecutor
from rclpy.callback_groups import ReentrantCallbackGroup, MutuallyExclusiveCallbackGroup
import rclpy
from rclpy.node import Node
import time

class Node1(Node):
    def __init__(self):
        super().__init__('node1')
        self.cb_group1_ = MutuallyExclusiveCallbackGroup()
        self.cb_group2_ = MutuallyExclusiveCallbackGroup()
        self.cb_group3_ = MutuallyExclusiveCallbackGroup()
        self.timer1 = self.create_timer(1.0, self.callback_timer1, callback_group=self.cb_group1_)
        self.timer2 = self.create_timer(1.0, self.callback_timer2, callback_group=self.cb_group2_)
        self.timer3 = self.create_timer(1.0, self.callback_timer3, callback_group=self.cb_group3_)

    def callback_timer1(self):
        time.sleep(2.0)
        self.get_logger().info("cb 1")

    def callback_timer2(self):
        time.sleep(2.0)
        self.get_logger().info("cb 2")

    def callback_timer3(self):
        time.sleep(2.0)
        self.get_logger().info("cb 3")

def main(args=None):
    rclpy.init(args=args)
    node1 = Node1()
    executor = MultiThreadedExecutor()
    executor.add_node(node1)

    try:
        executor.spin()
    finally:
        executor.shutdown()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

---

## 多Node的處理: Composition

- 圖解
    
    ```mermaid
    flowchart LR
        subgraph SE[Single Threaded Executor]
            A["Node 1<br/>callback 1, 2, 3"]
            B["Node 2<br/>callback 4, 5"]
        end
        subgraph ME[Multi Threaded Executor]
            subgraph G1[Mutually Exclusive]
                C["Node 1<br/>callback 1"]
            end
            subgraph G2[Mutually Exclusive]
                D["Node 1<br/>callback 2, 3"]
            end
            subgraph G3[Reentrant]
                E["Node 2<br/>callback 4, 5"]
            end
        end
    ```
    
- Single with 2 nodes.
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    from rclpy.node import Node
    from rclpy.executors import SingleThreadedExecutor
    import time
    
    class Node1(Node):
        def __init__(self):
            super().__init__("node1")
            self.timer1_ = self.create_timer(1.0, self.callback_timer1)
            self.timer2_ = self.create_timer(1.0, self.callback_timer2)
            self.timer3_ = self.create_timer(1.0, self.callback_timer3)
    
        def callback_timer1(self):
            time.sleep(2.0)
            self.get_logger().info("cb 1")
    
        def callback_timer2(self):
            time.sleep(2.0)
            self.get_logger().info("cb 2")
    
        def callback_timer3(self):
            time.sleep(2.0)
            self.get_logger().info("cb 3")
    
    class Node2(Node):
        def __init__(self):
            super().__init__("node2")
            self.timer4_ = self.create_timer(1.0, self.callback_timer4)
            self.timer5_ = self.create_timer(1.0, self.callback_timer5)
    
        def callback_timer4(self):
            time.sleep(2.0)
            self.get_logger().info("cb 4")
    
        def callback_timer5(self):
            time.sleep(2.0)
            self.get_logger().info("cb 5")
    
    def main(args=None):
        rclpy.init(args=args)
        node1 = Node1()
        node2 = Node2()
        executor = SingleThreadedExecutor()
        executor.add_node(node1)
        executor.add_node(node2)
        executor.spin()
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    ```
    
- multi with 2 nodes.

    - callback 3 一定不會執行，因為the priority of 2 is higher than 3.
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    from rclpy.node import Node
    from rclpy.executors import MultiThreadedExecutor
    from rclpy.callback_groups import ReentrantCallbackGroup, MutuallyExclusiveCallbackGroup
    import time
    
    class Node1(Node):
        def __init__(self):
            super().__init__("node1")
            self.cb_group1_ = MutuallyExclusiveCallbackGroup()
            self.cb_group2_ = MutuallyExclusiveCallbackGroup()
            self.timer1_ = self.create_timer(
                1.0, self.callback_timer1, callback_group=self.cb_group1_)
            self.timer2_ = self.create_timer(
                1.0, self.callback_timer2, callback_group=self.cb_group2_)
            self.timer3_ = self.create_timer(
                1.0, self.callback_timer3, callback_group=self.cb_group2_)
    
        def callback_timer1(self):
            time.sleep(2.0)
            self.get_logger().info("cb 1")
    
        def callback_timer2(self):
            time.sleep(2.0)
            self.get_logger().info("cb 2")
    
        def callback_timer3(self):
            time.sleep(2.0)
            self.get_logger().info("cb 3")
    
    class Node2(Node):
        def __init__(self):
            super().__init__("node2")
            self.cb_group_ = ReentrantCallbackGroup()
            self.timer4_ = self.create_timer(
                1.0, self.callback_timer4, callback_group=self.cb_group_)
            self.timer5_ = self.create_timer(
                1.0, self.callback_timer5, callback_group=self.cb_group_)
    
        def callback_timer4(self):
            time.sleep(2.0)
            self.get_logger().info("cb 4")
    
        def callback_timer5(self):
            time.sleep(2.0)
            self.get_logger().info("cb 5")
    
    def main(args=None):
        rclpy.init(args=args)
        node1 = Node1()
        node2 = Node2()
        executor = MultiThreadedExecutor()
        executor.add_node(node1)
        executor.add_node(node2)
        executor.spin()
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    ```

---

## 一些簡單的應用: subscription with callback

```cpp
#include "rclcpp/rclcpp.hpp"
#include "std_msgs/msg/string.hpp"

class MyNode : public rclcpp::Node
{
public:
    MyNode()
        : Node("my_node")
    {
        // 創建 Callback Group
        auto cb_group_1 = this->create_callback_group(rclcpp::CallbackGroupType::Reentrant);
        auto cb_group_2 = this->create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);

        // 訂閱者 1 使用 cb_group_1
        auto options_1 = rclcpp::SubscriptionOptions();
        options_1.callback_group = cb_group_1;
        this->subscription_1_ = this->create_subscription<std_msgs::msg::String>(
            "topic1", 10, 
            std::bind(&MyNode::callback1, this, std::placeholders::_1), 
            options_1);

        // 訂閱者 2 使用 cb_group_2
        auto options_2 = rclcpp::SubscriptionOptions();
        options_2.callback_group = cb_group_2;
        this->subscription_2_ = this->create_subscription<std_msgs::msg::String>(
            "topic2", 10, 
            std::bind(&MyNode::callback2, this, std::placeholders::_1), 
            options_2);
    }

private:
    void callback1(const std_msgs::msg::String::SharedPtr msg)
    {
        RCLCPP_INFO(this->get_logger(), "Received on topic1: %s", msg->data.c_str());
    }

    void callback2(const std_msgs::msg::String::SharedPtr msg)
    {
        RCLCPP_INFO(this->get_logger(), "Received on topic2: %s", msg->data.c_str());
    }

    rclcpp::Subscription<std_msgs::msg::String>::SharedPtr subscription_1_;
    rclcpp::Subscription<std_msgs::msg::String>::SharedPtr subscription_2_;
};

int main(int argc, char **argv)
{
    rclcpp::init(argc, argv);
    auto node = std::make_shared<MyNode>();
    rclcpp::spin(node);
    rclcpp::shutdown();
    return 0;
}
```
