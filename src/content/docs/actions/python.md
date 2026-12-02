---
title: "Actions：Python 版本"
description: "Python Action Server、Client 與 Goal Policy"
---

### Server: only one goal (without goal policy)

- With multi-thread
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    import time
    from rclpy.node import Node
    from rclpy.action import ActionServer, GoalResponse ,CancelResponse
    from rclpy.action.server import ServerGoalHandle
    from my_robot_interfaces.action import CountUntil
    from rclpy.executors import MultiThreadedExecutor
    from rclpy.callback_groups import ReentrantCallbackGroup
    
    class CountUntilServerNode(Node):
        def __init__(self):
            super().__init__("count_until_server")
            
            # multi-thread
            self.callback_group = ReentrantCallbackGroup()
    
            self.count_until_server_ = ActionServer(
                self,
                CountUntil,
                "count_until",
                goal_callback = self.goal_callback,
                cancel_callback=self.cancel_callback,
                execute_callback = self.execute_callback,
                callback_group = self.callback_group  #將 goal_callback、cancel_callback 和 execute_callback 各自獨立運行在不同的執行緒中。
            ) 
    
            self.get_logger().info("Action server has been started.")
        
        # 1.
        def goal_callback(self, goal_request: CountUntil.Goal):
    
            # 增加日誌以檢查接收到的目標值
            self.get_logger().info(f"Received goal: target_number={goal_request.target_number}, period={goal_request.period}")
            
            # Validate the goal request
            if goal_request.target_number < 0: # REJECT the goal
                return GoalResponse.REJECT
            
            self.get_logger().info("Accepting the goal.")
            return GoalResponse.ACCEPT
        # 2.
        def cancel_callback(self, goal_handle: ServerGoalHandle):
            self.get_logger().info("Received a cancel request")
            return CancelResponse.ACCEPT # 可取消任務  # or REJECT
    
        # 3. main code  
        def execute_callback(self,goal_handle: ServerGoalHandle):
            # 1. Get request from goal
            target_number = goal_handle.request.target_number
            period = goal_handle.request.period
            
            # 2. return parameters
            feedback = CountUntil.Feedback()
            result = CountUntil.Result()
            
            # 3. Start to Execute the action !!! ***
            self.get_logger().info("Executing the goal")
    
            counter = 0
            for i in range(target_number):
                
                # Cancel status !
                if goal_handle.is_cancel_requested:
                    self.get_logger().info("Canceling the goal")
                    goal_handle.canceled()
                    result.reached_number = counter
                    return result
                
                # Execute status
                counter += 1
                self.get_logger().info(str(counter))
                # send the feedback: Feedback doesn't affect the Action State Machine.
                feedback.current_number = counter
                goal_handle.publish_feedback(feedback)
                time.sleep(period)
    
            # 3. Once done, set goal final state
            goal_handle.succeed()       # goal_handle.abort()
    
            # 4. and send the result    
            result.reached_number = counter
            return result #return for python code

    def main(args=None):
        rclpy.init(args=args)
        node = CountUntilServerNode()
        executor = MultiThreadedExecutor()
        rclpy.spin(node, executor)
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    ```

---

### Client

- client structure
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    from rclpy.node import Node
    from rclpy.action import ActionClient
    from rclpy.action.client import ClientGoalHandle ,GoalStatus
    from my_robot_interfaces.action import CountUntil
    
    class CountUntilClientNode(Node):
    
        def __init__(self):
            super().__init__("count_until_client")
            self.count_until_client_ = ActionClient(self, CountUntil, "count_until")
    
        def send_goal(self, target_number, period):
            # Wait for the server
            self.get_logger().info("Waiting for action server...")
            self.count_until_client_.wait_for_server()
            self.get_logger().info("Action server available.")
    
            # Create a goal
            goal = CountUntil.Goal()
            goal.target_number = target_number
            goal.period = period
    
            # Send the goal
            self.get_logger().info("Sending goal")
            self.count_until_client_. \
                send_goal_async(goal, feedback_callback = self.goal_feedback_callback). \
                add_done_callback(self.goal_response_callback)
            
            # # Send a cancel request 2 seconds later
            self.timer_ = self.create_timer(2.0, self.cancel_goal)
    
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
            number = feedback_msg.feedback.current_number
            self.get_logger().info("Got feedback: " + str(number))
            
            # Feedback: 也可以放Cancel goal的條件 但12/9不會寫=-= 
            # if number > 3 : 
            #     self.cancel_goal

        # B. After completing the task, the server sends the result to the client.
        def goal_result_callback(self, future):
            try:
                status = future.result().status
                result = future.result().result
                self.get_logger().info("Result: " + str(result.reached_number))
    
                if status == GoalStatus.STATUS_SUCCEEDED:
                    self.get_logger().info("Success")
                elif status == GoalStatus.STATUS_ABORTED:
                    self.get_logger().error("Aborted")
                elif  status == GoalStatus.STATUS_CANCELED:
                    self.get_logger().warn("CANCELED")
    
                self.get_logger().info("Result: " + str(result.reached_number))
    
            except Exception as e:
                self.get_logger().error(f"Result callback failed: {e}")
    
    def main(args=None):
        rclpy.init(args=args)
        node = CountUntilClientNode()
        # Send a goal to count to 10 with a period of 0.5 seconds
        # *** IMPORTANT *** 
        node.send_goal(10, 0.5)  
        rclpy.spin(node)
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    
    ```

- Goal Policy 1:  **Refuse new goal if current goal still active.(舊>新)**
    - setting in Server
        
        ```python
        #!/usr/bin/env python3
        import rclpy
        import time
        import threading
        from rclpy.node import Node
        from rclpy.action import ActionServer, GoalResponse ,CancelResponse
        from rclpy.action.server import ServerGoalHandle
        from my_robot_interfaces.action import CountUntil
        from rclpy.executors import MultiThreadedExecutor
        from rclpy.callback_groups import ReentrantCallbackGroup
        
        class CountUntilServerNode(Node):
            def __init__(self):
                super().__init__("count_until_server")
                # multi-thread
                self.callback_group = ReentrantCallbackGroup()
                # for goal policy
                self.goal_handle_ : ServerGoalHandle = None
                self.goal_lock_ = threading.Lock() # type: ignore
        
                self.count_until_server_ = ActionServer(
                    self,
                    CountUntil,
                    "count_until",
                    goal_callback = self.goal_callback,
                    cancel_callback=self.cancel_callback,
                    execute_callback = self.execute_callback,
                    callback_group = self.callback_group  #將 goal_callback、cancel_callback 和 execute_callback 各自獨立運行在不同的執行緒中。
                ) 
        
                self.get_logger().info("Action server has been started.")
            
            # 1.
            def goal_callback(self, goal_request: CountUntil.Goal):
        
                self.get_logger().info(f"Received goal: target_number={goal_request.target_number}, period={goal_request.period}")
                
                # Policy: refuse new goal if current goal still active
                with self.goal_lock_:
                    if self.goal_handle_ is not None and self.goal_handle_.is_active:
                        self.get_logger().info("A goal is already active, rejecting new goal")
                        return GoalResponse.REJECT #positive logic
        
                # Validate the goal request
                if goal_request.target_number <= 0: # REJECT the goal
                    return GoalResponse.REJECT
                
                self.get_logger().info("Accepting the goal.")
                return GoalResponse.ACCEPT
            # 2.
            def cancel_callback(self, goal_handle: ServerGoalHandle):
                self.get_logger().info("Received a cancel request")
                return CancelResponse.ACCEPT # 可取消任務  # or REJECT
        
            # 3. main code  
            def execute_callback(self,goal_handle: ServerGoalHandle):
                with self.goal_lock_:
                    self.goal_handle_ = goal_handle
        
                # 1. Get request from goal
                target_number = goal_handle.request.target_number
                period = goal_handle.request.period
                
                # 2. return parameters
                feedback = CountUntil.Feedback()
                result = CountUntil.Result()
                
                # 3. Start to Execute the action !!! ***
                self.get_logger().info("Executing the goal")
        
                counter = 0
                for i in range(target_number):
                    
                    # Cancel status !
                    if goal_handle.is_cancel_requested:
                        self.get_logger().info("Canceling the goal")
                        goal_handle.canceled()
                        result.reached_number = counter
                        return result
                    
                    # Execute status
                    counter += 1
                    self.get_logger().info(str(counter))
                    # send the feedback: Feedback doesn't affect the Action State Machine.
                    feedback.current_number = counter
                    goal_handle.publish_feedback(feedback)
                    time.sleep(period)
        
                # 3. Once done, set goal final state
                goal_handle.succeed()       # goal_handle.abort()
        
                # 4. and send the result    
                result.reached_number = counter
                return result #return for python code

        def main(args=None):
            rclpy.init(args=args)
            node = CountUntilServerNode()
            executor = MultiThreadedExecutor()
            rclpy.spin(node, executor)
            rclpy.shutdown()
        
        if __name__ == "__main__":
            main()
        
        ```
        
- Goal Policy 2:  **Preempt the current goal if a new goal is received. (新>舊)**
    
    ```python
    #!/usr/bin/env python3
    import rclpy
    import time
    import threading
    from rclpy.node import Node
    from rclpy.action import ActionServer, GoalResponse ,CancelResponse
    from rclpy.action.server import ServerGoalHandle
    from my_robot_interfaces.action import CountUntil
    from rclpy.executors import MultiThreadedExecutor
    from rclpy.callback_groups import ReentrantCallbackGroup
    
    class CountUntilServerNode(Node):
        def __init__(self):
            super().__init__("count_until_server")
            # multi-thread
            self.callback_group = ReentrantCallbackGroup()
            # for goal policy
            self.goal_handle_ : ServerGoalHandle = None
            self.goal_lock_ = threading.Lock() # type: ignore
    
            self.count_until_server_ = ActionServer(
                self,
                CountUntil,
                "count_until",
                goal_callback = self.goal_callback,
                cancel_callback=self.cancel_callback,
                execute_callback = self.execute_callback,
                callback_group = self.callback_group  #將 goal_callback、cancel_callback 和 execute_callback 各自獨立運行在不同的執行緒中。
            ) 
    
            self.get_logger().info("Action server has been started.")
        
        # 1.
        def goal_callback(self, goal_request: CountUntil.Goal):
    
            self.get_logger().info(f"Received goal: target_number={goal_request.target_number}, period={goal_request.period}")

            # Validate the goal request
            if goal_request.target_number <= 0: # REJECT the goal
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
            with self.goal_lock_:
                self.goal_handle_ = goal_handle
    
            # 1. Get request from goal
            target_number = goal_handle.request.target_number
            period = goal_handle.request.period
            
            # 2. return parameters
            feedback = CountUntil.Feedback()
            result = CountUntil.Result()
            
            # 3. Start to Execute the action !!! ***
            self.get_logger().info("Executing the goal")
    
            counter = 0
            for i in range(target_number):
    
                # Aborted
                if not goal_handle.is_active:
                    result.reached_number = counter
                    return result
    
                # Cancel status !
                if goal_handle.is_cancel_requested:
                    self.get_logger().info("Canceling the goal")
                    goal_handle.canceled()
                    result.reached_number = counter
                    return result
                
                # Execute status
                counter += 1
                self.get_logger().info(str(counter))
                # send the feedback: Feedback doesn't affect the Action State Machine.
                feedback.current_number = counter
                goal_handle.publish_feedback(feedback)
                time.sleep(period)
    
            # 3. Once done, set goal final state
            goal_handle.succeed()       # goal_handle.abort()
    
            # 4. and send the result    
            result.reached_number = counter
            return result #return for python code

    def main(args=None):
        rclpy.init(args=args)
        node = CountUntilServerNode()
        executor = MultiThreadedExecutor()
        rclpy.spin(node, executor)
        rclpy.shutdown()
    
    if __name__ == "__main__":
        main()
    
    ```
    
- Goal Policy 3: **Queue goal**
    - one goal after another.
    - （這一段還沒補上程式碼）

```bash
ros2 run actions_py count_until_server

ros2 run actions_py count_until_client
```
