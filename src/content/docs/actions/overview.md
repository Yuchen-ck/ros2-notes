---
title: "Actions 長時間持續的雙向溝通"
description: "為什麼需要 Action，以及它的結構"
---

## "Topics + services + actions ➜ Work on any ROS 2 application"

```xml
1. Topics：資料流（數據流）
2. Services：用於快速計算或動作的客戶端/伺服器模式
3. Actions：用於執行較長時間的動作，支持取消、回饋等功能的客戶端/伺服器模式
```

---

- 為什麼以下的案例不適合Service?
    
    ```mermaid
    flowchart LR
        C([ROS node<br/>Client]) -- "Move to (x, y)" --> S[[move_robot service]]
        S --> R([機器人<br/>Server])
        R -- "Success / Failure" --> S
        S --> C
    ```
    
    1. **任務執行時間較長** 
        - 圖中所示的動作是讓機器人移動到指定的 (x, y) 位置。
        - 這類任務通常需要較長的執行時間（幾秒甚至幾分鐘），而 **Service** 並不適合處理這種長時間執行的任務，因為 Service 的設計目的是處理**快速**完成的請求與響應。
    2. **需要持續回饋 (Feedback)**
        - 使用 Actions 時，可以在任務執行過程中向客戶端提供任務進度（例如完成進度的百分比）。
    3. **支援取消任務 (Cancel Goal)**
        - 使用 Actions，可以在執行過程中隨時取消任務（例如機器人中途停止移動）。
        - 這在需要高靈活性和即時控制的應用中非常重要，例如避開突發障礙物或緊急停止。
        - **Service** 無法實現這一點，因為它的請求一旦被發送，就**無法中斷**執行。
    4. **任務結果更具彈性**
        - Actions 的結構包括 **目標 (Goal)**、**回饋 (Feedback)** 和 **結果 (Result)**。
        - 當任務完成後，伺服器可以返回更豐富的結果資訊給客戶端，例如導航成功的詳細資訊（最終位置、耗時等）或失敗的原因。
        - 而 Service 的回應只有單次結果，無法提供這種細粒度的資訊。

---

- Actions的結構
    
    ```mermaid
    sequenceDiagram
        participant C as Action Client
        participant S as Action Server
        C->>S: Send goal：移動到 (x, y)
        S-->>C: Goal accepted / rejected
        S-->>C: Feedback（持續回報）
        opt 中途取消
            C->>S: Cancel goal
            S-->>C: Response code
        end
        C->>S: Request result
        S-->>C: Result
    ```
    
    - Action Client
        1. First, **send a goal** to the Action Server.
        2. If the goal is accepted, the Action Client can monitor feedback and **request the result** after the goal is completed.
        3. The Action Client also has the option to **cancel the goal** request at any time.
    - Action Server
        1. Feedback the process.
        2. send Goal Status (not necessary)
    - 可以同時有多個Action Client
        
        ```mermaid
        flowchart LR
            A([Action client 1]) -- Send goal --> S([Action server])
            A -- Send goal --> S
            B([Action client 2]) -- Send goal --> S
            C([更多 client]) -- Send goal --> S
        ```

---

### 如何撰寫Actions?

- 定義好CountUntil.action
    
    ```bash
    ros2 interface show my_robot_interfaces/action/CountUntil
    ```
    
    ```xml
    # Goal
    int64 target_number
    float64 period
    ---
    # Result
    int64 reached_number
    ---
    # Feedback
    int64 current_number
    ```
    
    - 更新 `package.xml`
        
        ```xml
        <?xml version="1.0"?>
        <?xml-model href="http://download.ros.org/schema/package_format3.xsd" schematypens="http://www.w3.org/2001/XMLSchema"?>
        <package format="3">
          <name>my_robot_interfaces</name>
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
        
    - 更新`CMakeLists.txt`

---

## Actions 基本程式碼架構

- Basic Action structure
    
    ```mermaid
    flowchart LR
        C([Node 1<br/>Client]) -- "send goal / cancel goal" --> A["action 介面<br/>Goal：int order<br/>Feedback：int 陣列 sequence<br/>Result：int 陣列 sequence"]
        S([Node 2<br/>Server]) -- "status / feedback / result" --> A
    ```
    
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

---

[Actions：Python 版本](../../actions/python/)

[Actions：C++ 版本](../../actions/cpp/)

[Actions：作業](../../actions/homework/)
