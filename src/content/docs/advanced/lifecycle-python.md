---
title: "Lifecycle：Python 版本"
description: "把一般 node 改成 Lifecycle node，並寫一個 manager"
---

- image
    
    ```mermaid
    stateDiagram-v2
        [*] --> unconfigured
        unconfigured --> inactive: on_configure
        inactive --> unconfigured: on_cleanup
        inactive --> active: on_activate
        active --> inactive: on_deactivate
        unconfigured --> finalized: on_shutdown
        inactive --> finalized: on_shutdown
        active --> finalized: on_shutdown
        finalized --> [*]
    ```
    
    包含錯誤處理的完整狀態圖，請看 [ROS 2 Design：Managed nodes](https://design.ros2.org/articles/node_lifecycle.html)。
    
- 修改以下的程式片段成Lifecycle
    - `number_publisher.py`
        
        ```python
        #!/usr/bin/env python3
        import rclpy
        from rclpy.node import Node
        
        from example_interfaces.msg import Int64
        
        class NumberPublisherNode(Node):
            def __init__(self):
                super().__init__("number_publisher")
                self.number_ = 1
                self.publish_frequency_ = 1.0
                self.number_publisher_ = self.create_publisher(Int64, "number", 10)
                self.number_timer_ = self.create_timer(
                    1.0 / self.publish_frequency_, self.publish_number)
                self.get_logger().info("Number publisher has been started.")
        
            def publish_number(self):
                msg = Int64()
                msg.data = self.number_
                self.number_publisher_.publish(msg)
                self.number_ += 1
        
        def main(args=None):
            rclpy.init(args=args)
            node = NumberPublisherNode()
            rclpy.spin(node)
            rclpy.shutdown()
        ```

---

## **修改成 Lifecycle 的步驟**

- full code
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    from rclpy.lifecycle import LifecycleNode
    from rclpy.lifecycle import LifecycleState
    from rclpy.lifecycle import TransitionCallbackReturn
    from example_interfaces.msg import Int64
    
    class NumberPublisherNode(LifecycleNode):
        def __init__(self):
            super().__init__("number_publisher")
            self.get_logger().info("IN constructor")
            self.number_ = 1
            self.publish_frequency_ = 1.0
            self.number_publisher_ = None
            self.number_timer_ = None
    
        # Create ROS2 communications
        def on_configure(self, previous_state: LifecycleState):
            self.get_logger().info("IN on_configure")
            self.number_publisher_ = self.create_lifecycle_publisher(Int64, "number", 10)
            self.number_timer_ = self.create_timer(
                1.0 / self.publish_frequency_, self.publish_number)
            self.number_timer_.cancel()
            return TransitionCallbackReturn.SUCCESS
    
        def on_cleanup(self, previous_state: LifecycleState):
            self.get_logger().info("IN on_cleanup")
            self.number_publisher_ = self.create_lifecycle_publisher(Int64, "number", 10)
            self.number_timer_ = self.create_timer(
                1.0 / self.publish_frequency_, self.publish_number)
            return TransitionCallbackReturn.SUCCESS
        
        # Activate the main code 
        def on_activate(self, previous_state: LifecycleState):
            self.get_logger().info("IN on_activate")
            
            self.number_timer_.reset()
    
            return super().on_activate(previous_state) 
        
        def on_deactivate(self, previous_state: LifecycleState):
            self.get_logger().info("IN on_deactivate")
    
            self.number_timer_.cancel()
            
            return super().on_deactivate(previous_state) 
        
        def on_shutdown(self, previous_state: LifecycleState):
            self.get_logger().info("IN on shutdown")
            self.destroy_lifecycle_publisher(self.number_publisher_)
            self.destroy_timer(self.number_timer_)
            return TransitionCallbackReturn.SUCCESS
    
        def publish_number(self):
            msg = Int64()
            msg.data = self.number_
            self.number_publisher_.publish(msg)
            self.number_ += 1
    
    def main(args=None):
        rclpy.init(args=args)
        node = NumberPublisherNode()
        rclpy.spin(node)
    ```
    
1. import `LifecycleNode` ⇒ `from rclpy.lifecycle import LifecycleNode`
2. `on_configure` state
    1. create timer
    2. create lifecycle_publisher
    
    ```python
    class NumberPublisherNode(LifecycleNode):
        def __init__(self):
            super().__init__("number_publisher")
            ...
    
        def on_configure(self, previous_state: LifecycleState):
            self.get_logger().info("IN on_configure")
            self.number_publisher_ = self.create_lifecycle_publisher(Int64, "number", 10)
            self.number_timer_ = self.create_timer(
                1.0 / self.publish_frequency_, self.publish_number)
            return TransitionCallbackReturn.SUCCESS
    ```
    
3. `on_cleanup` state:  與`on_configure` 相反。
    
    ```python
        def on_cleanup(self, previous_state: LifecycleState):
            self.get_logger().info("IN on_cleanup")
            self.number_publisher_ = self.create_lifecycle_publisher(Int64, "number", 10)
            self.number_timer_ = self.create_timer(
                1.0 / self.publish_frequency_, self.publish_number)
            return TransitionCallbackReturn.SUCCESS
    ```
    
4. `on_activate` state: 
    
    ```python
        def on_activate(self, previous_state: LifecycleState):
            self.get_logger().info("IN on_activate")
    
            return super().on_activate(previous_state) 
    ```
    
5. `on_deactivate` state:  與`on_activate` 相反。
    
    ```python
    		def on_deactivate(self, previous_state: LifecycleState):
    		        self.get_logger().info("IN on_deactivate")
    		        return super().on_deactivate(previous_state)
    ```
    
6. `on_shutdown` state:
    
    ```python
        def on_shutdown(self, previous_state: LifecycleState):
            self.get_logger().info("IN on shutdown")
            self.destroy_lifecycle_publisher(self.number_publisher_)
            self.destroy_timer(self.number_timer_)
            return TransitionCallbackReturn.SUCCESS
    ```

---

### Processing Error(直接用TRY-CATCH除錯就好)

```python
    def on_error(self, previous_state: LifecycleState):
        self.get_logger().info("IN on_error")
        self.destroy_lifecycle_publisher(self.number_publisher_)
        self.destroy_timer(self.number_timer_)
        # do some checks, if ok, then return SUCCESS, if not FAILURE
        return TransitionCallbackReturn.SUCCESS
```

---

### Lifecycle Node Manager : Using Lifecycle Services

- `lifecycle_manager.py`
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    import time
    from rclpy.node import Node
    from lifecycle_msgs.srv import ChangeState
    from lifecycle_msgs.msg import Transition
    
    class LifecycleNodeManager(Node):
        def __init__(self):
            super().__init__("lifecycle_manager")
            self.declare_parameter("managed_node_name", rclpy.Parameter.Type.STRING)
            node_name = self.get_parameter("managed_node_name").value
            service_change_state_name = "/" + node_name + "/change_state"
            self.client = self.create_client(ChangeState, service_change_state_name)
            
        def change_state(self, transition: Transition):
            self.client.wait_for_service()
            request = ChangeState.Request()
            request.transition = transition
            future = self.client.call_async(request)
            rclpy.spin_until_future_complete(self, future)
        
        def initialization_sequence(self):
            # Unconfigured to Inactive
            self.get_logger().info("Trying to switch to configuring")
            transition = Transition()
            transition.id = Transition.TRANSITION_CONFIGURE
            transition.label = "configure"
            self.change_state(transition)
            self.get_logger().info("Configuring OK, now inactive")
    
            # sleep just for the example
            time.sleep(3)
    
            # Inactive to Active
            self.get_logger().info("Trying to switch to activating")
            transition = Transition()
            transition.id = Transition.TRANSITION_ACTIVATE
            transition.label = "activate"
            self.change_state(transition)
            self.get_logger().info("Activating OK, now active")
    
    def main(args=None):
        rclpy.init(args=args)
        node = LifecycleNodeManager()
        node.initialization_sequence()
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    
    ```
    
- implement
    
    ```bash
    # terminal 1
    ros2 run lifecycle lifecycle_talker
    
    #terminal 2
    ros2 run lifecycle_py lifecycle_manager --ros-args -p managed_node_name:=lifecycle_talker
    ```

---

### Lifecycle Node Manager : Using Launch Files

### With XML file and load lifecycle

- 比python code來撰寫launch還簡單很多

```xml
<launch>
    <let name="number_node_name" value="my_number_publisher" />
    <node pkg="lifecycle_py" exec="number_publisher" name="$(var number_node_name)"/>
    <node pkg="lifecycle_py" exec="lifecycle_node_manager">
        <param name="managed_node_name" value="$(var number_node_name)"/>
    </node>
</launch>
```
