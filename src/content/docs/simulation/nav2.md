---
title: "Navigation（Nav2）"
description: "SLAM 建圖、導航、Costmap 與 Recovery Behavior"
---

- 架構圖
    
    ```mermaid
    flowchart LR
        AM[amcl] -- tf --> MB
        ST[sensor transforms] -- tf --> MB
        OD[odometry source] -- odom --> MB
        subgraph MB[move_base]
            GP[global planner] -- Path --> LP[local planner]
            GC[global costmap] --> GP
            LC[local costmap] --> LP
            RB[recovery behaviors]
        end
        MS[map_server] -- map --> GC
        SS[sensor sources] -- "LaserScan / PointCloud" --> GC
        SS --> LC
        GOAL[導航目標] -- PoseStamped --> GP
        LP -- cmd_vel --> BC[base controller]
    ```

    這是 ROS 1 `move_base` 的架構，用來理解 planner 與 costmap 的分工。Nav2 把它拆成多個獨立的 server，詳見 [Nav2 官方文件](https://docs.nav2.org/)。
    
- download Nav2
    
    ```bash
    sudo apt install ros-humble-navigation2 ros-humble-nav2-bringup ros-humble-turtlebot3*
    ```

---

### Navigation: a 2 steps process

- Step 1: Create a map (with SLAM) with光達
    - SLAM: **Simultaneous Localization and Mapping 同步定位與建圖**
- Step 2: Make the robot navigate from point A to point B

---

### SLAM (**Simultaneous Localization and Mapping)**

1. **SLAM (Simultaneous Localization and Mapping)** 是一種用於**建立地圖**和**定位機器人自身位置**的演算法。簡單來說，SLAM 可以讓機器人在未知環境中，同時進行以下兩個任務：
    1. **Mapping (建圖)**：
    SLAM 通過感測器（如激光雷達、攝像頭或深度相機）收集環境資訊，並根據這些數據繪製出環境的地圖。
    2. **Localization (定位)**：
    SLAM 還會估算機器人在地圖中的位置和姿態，讓機器人知道自己目前在環境中的哪裡。
    
    由於這兩個過程是同步進行的，因此稱為「同步定位與建圖」。在機器人導航中，SLAM 是**建立地圖**的一種核心技術和演算法。
    
2. 不只是建立地圖的演算法，是**一系列的技術組合!**
    - **Li-DAR SLAM**：使用激光雷達進行建圖與定位。
    - **Visual SLAM**：使用攝像頭進行建圖與定位。
    - **RGB-D SLAM**：結合深度資訊進行建圖。

(GMapping是ROS1的技術，ROS2已經沒有繼續支援，因為該技術不夠精準太舊了。)

### Cartographer 取代 GMapping

---

### 1. Create a map (with SLAM): Turtlebot3 and SLAM

- TurtleBot3 的 SLAM 可以透過以下命令執行：
    
    ```bash
    ros2 launch turtlebot3_gazebo turtlebot3_world.launch.py
    ```
    
- 使用 Google 的 Cartographer 來執行地圖生成
    
    ```bash
    ros2 launch turtlebot3_cartographer cartographer.launch.py use_sim_time:=True
    ```
    
- 移動TurtleBot3機器人
    
    ```bash
     ros2 run turtlebot3_teleop teleop_keyboard
    ```
    
- 存地圖檔
    
    ```bash
    ros2 run nav2_map_server map_saver_cli -f ~maps/my_house
    ```
    
- 執行結果
    - map另存後會有兩個檔案
        1. my_house.pgm
        2. my_house.yaml
            - `yaml` file的參數解釋
                
                ```yaml
                image: my_house.pgm
                mode: trinary
                resolution: 0.05
                origin: [-5.76, -5.14, 0]
                negate: 0
                occupied_thresh: 0.65
                free_thresh: 0.25
                ```
                
                ### **1. `image: my_house.pgm`**
                
                - **用途**：指定地圖文件的名稱。
                - **值**：`my_house.pgm` 是地圖的圖像文件，格式為 PGM（Portable GrayMap）。
                - **作用**：此圖像文件是機器人建圖過程中生成的，表示環境的占用情況：
                    - 白色（255）：可通行區域。
                    - 黑色（0）：障礙物。
                    - 灰色：未知區域。
                
                ### **2. `mode: trinary`**
                
                - **用途**：指定地圖的模式。
                - **值**：`trinary` 表示地圖有三種狀態：
                    - 障礙物（黑色）。
                    - 空閒區域（白色）。
                    - 未知區域（灰色）。
                - **作用**：此模式常用於簡化處理，明確劃分障礙物和空閒區域。
                
                ### **3. `resolution: 0.05`**
                
                - **用途**：定義地圖的解析度。
                - **值**：`0.05`（單位：米），表示地圖中每個像素的實際尺寸為 5 厘米。
                - **作用**：解析度決定地圖的精細程度，較小的值提供更高的細節，但可能增加計算負擔。
                
                ### 4. `origin: [-5.76, -5.14, 0]`
                
                - **用途**：定義地圖原點在世界座標中的位置。
                - **值**：
                    - `[-5.76, -5.14]`：地圖左下角（像素原點）在世界座標系中的位置。
                    - `0`：地圖的旋轉角度（以弧度為單位），`0` 表示沒有旋轉。
                - **作用**：將地圖對齊到真實世界的坐標系。
                
                ### **5. `negate: 0`**
                
                - **用途**：指示是否反轉地圖顏色。
                - **值**：`0` 表示不反轉，`1` 表示反轉（黑白顏色顛倒）。
                - **作用**：解決地圖顏色與占用區域的定義不一致的問題。
                
                ### **6. `occupied_thresh: 0.65`**
                
                - **用途**：設定占用（障礙物）的閾值。
                - **值**：`0.65` 表示地圖中像素值大於或等於 0.65 的區域被視為障礙物。
                - **作用**：幫助導航系統識別障礙物區域。
                
                ### **7. `free_thresh: 0.25`**
                
                - **用途**：設定空閒（可通行）區域的閾值。
                - **值**：`0.25` 表示地圖中像素值小於或等於 0.25 的區域被視為可通行區域。
                - **作用**：幫助導航系統區分空閒區域與未知區域。
            
            ![存檔後的 my_house.pgm 地圖與 my_house.yaml 內容](../../../assets/simulation/nav2/saved-map.png)

---

### 2. Make the robot navigate from point A to point B

- Download CycloneDDS
    - install
        
        ```bash
        sudo apt install ros-humble-rmw-cyclonedds-cpp
        ```

        安裝後，把 ROS 2 的中介層改成 CycloneDDS：

        ```bash
        export RMW_IMPLEMENTATION=rmw_cyclonedds_cpp
        ```

        驗證是否生效，輸出應該是 `rmw_cyclonedds_cpp`：

        ```bash
        printenv | grep RMW_IMPLEMENTATION
        ```

        最後啟動 ROS 2 節點，檢查通信是否正常。
        
- start the robot:
    
    ```bash
    ros2 launch turtlebot3_gazebo turtlebot3_world.launch.py
    ```
    
- Start Rviz and load a predefined map
    
    ```bash
    ros2 launch turtlebot3_navigation2 navigation2.launch.py use_sim_time:=True map:=maps/my_map.yaml
    ```
    
    - 移動機器人的方式:
        1. 在RViz，**使用 "2D Nav Goal" 工具**：
            - 點擊 RViz 工具欄中的 **"2D Nav Goal"** 按鈕。
            - 在地圖上點擊並拖動滑鼠，指示機器人的目標位置和朝向。
            
            ![RViz 2 工具列中的 Nav2 Goal 按鈕與 costmap](../../../assets/simulation/nav2/rviz-nav2-goal.png)
            
        2. **學習寫程式去控制!!!**
            - 編寫自定義的Node，可持續發布消息
                
                ```python
                import rclpy
                from rclpy.node import Node
                from geometry_msgs.msg import PoseStamped
                
                class MoveRobotNode(Node):
                    def __init__(self):
                        super().__init__('move_robot')
                        self.publisher = self.create_publisher(PoseStamped, '/goal_pose', 10)
                        self.timer = self.create_timer(1.0, self.publish_goal)
                
                    def publish_goal(self):
                        goal = PoseStamped()
                        goal.header.frame_id = 'map'
                        goal.pose.position.x = 1.0  # 設定目標點 X
                        goal.pose.position.y = 2.0  # 設定目標點 Y
                        goal.pose.orientation.w = 1.0  # 保持方向
                        self.publisher.publish(goal)
                        self.get_logger().info("Published goal!")
                
                def main(args=None):
                    rclpy.init(args=args)
                    node = MoveRobotNode()
                    rclpy.spin(node)
                    node.destroy_node()
                    rclpy.shutdown()
                
                if __name__ == '__main__':
                    main()
                
                ```

---

## Navs2 Stack的核心元件
- **Global Planner Local Planner and Local Planner**
    1. **Global Planner**（全域規劃器）
        - **全域路徑規劃**：根據機器人的地圖，生成從起點到目標點的全局路徑。
        - 目標：找到一條可行的、最優的路徑（通常根據距離最短）。
    2.  **Local Planner**（局部規劃器）
        - **局部路徑調整**：基於全域路徑進行動態調整，確保機器人在避開障礙物的同時跟隨全域路徑。
        - 目標：計算安全且可行的即時運動指令（如速度和方向）。
    3. **Costmap**（代價地圖）
        - 提供機器人導航時的環境資訊，供 Global Planner 和 Local Planner 使用。
        - 每個地圖單元（像素）包含「代價值」，表示該區域的可通行性：
            - Lower Pixel Value：代表該區域易於通行（例如空閒區域）。
            - Higher Pixel Value：代表該區域困難或不可通行（例如障礙物）。
- Global Planner 是像 GPS 導航；Local Planner 就像你開車時處理路況。
    - **Global Planner 是像 GPS 導航：**
        - 功能：基於靜態地圖（如建築地圖）規劃全局路徑。
        - 目的：找到從起點到目標的最佳路徑（如最短距離）。
        - 特點：提供全局視角，但忽略動態障礙物。
    - **Local Planner 就像你開車時處理路況：**
        - 功能：根據感測器數據，動態調整運動路徑。
        - 目的：避開即時出現的障礙物（如行人或移動物體）。
        - 特點：遵循全域規劃的路徑，確保導航的安全性和實用性。
    - **兩者的協同工作：**
        - Global Planner 提供宏觀的方向指引（整體路徑）。
        - Local Planner 動態適應周圍環境，確保路徑可行。
        - 共同目標：讓機器人順利、安全地從起點導航到目標位置。

---

- 假設機器人的 `robot_radius = 0.22`，以下是機器人對障礙物的判斷：
    1. **障礙物距離 = 0.1 米**：
        - 小於 0.22 米，路徑不可行。
        - 理解：障礙物太近，會碰撞。
    2. **障礙物距離 = 0.22 米**：
        - 等於 0.22 米，路徑仍然被認為是安全的。
        - 理解：剛好在邊界上，不會碰撞。
    3. **障礙物距離 = 0.5 米**：
        - 大於 0.22 米，完全安全。
        - 理解：障礙物距離足夠遠，不會影響導航。
    - `robot_radius`越小，離實際障礙物越近，越容易撞到。

---

## Recovery Behavior 機器人自我修正的機制
- Table
    
    | 主要功能 | 對應動作 | 舉例 |
    | --- | --- | --- |
    | 解決障礙物卡住的問題 | Backup Recovery、Spin Recovery | 機器人卡在狹窄的地方，後退或原地旋轉重新檢查環境。 |
    | 重新規劃路徑 | Replanning | 路徑被新障礙物阻塞，重新生成全域路徑繞過障礙物。 |
    | 動態環境適應 | Spin Recovery、Clear Costmap Recovery | 行人在路上阻擋機器人，原地旋轉等待或清除感測器的假障礙物數據。 |
    | 提升導航的穩健性 | Clear Costmap Recovery、Replanning | 清除不正確的障礙物數據或重新計算路徑，以保證系統在突發狀況下仍能穩定工作。 |
    
- 可解決的問題
    
    ### **1. 解決障礙物卡住的問題**
    
    - **描述**：機器人在前進時因障礙物無法繼續前進，需要採取動作脫困。
    - **對應動作**：
        - **Backup Recovery**：
            - 後退一定距離以避開障礙物。
            - 例子：機器人正面接近牆壁，後退以繞過障礙物。
        - **Spin Recovery**：
            - 原地旋轉重新掃描周圍環境，嘗試找到新的出路。
            - 例子：機器人被障礙物卡住，轉圈重新檢查可行路徑。
    
    ---
    
    ### **2. 重新規劃路徑**
    
    - **描述**：當機器人無法到達目標位置時，需要重新生成全域路徑。
    - **對應動作**：
        - **Replanning**：
            - 觸發全域規劃器生成新的路徑。
            - 例子：路徑上新增了一個大型障礙物，全域路徑重新計算，選擇繞行。
    
    ---
    
    ### **3. 動態環境適應**
    
    - **描述**：當機器人遇到突然出現的動態障礙物（如移動中的人或物體），需要及時調整策略。
    - **對應動作**：
        - **Spin Recovery**：
            - 原地旋轉重新檢查環境，確保避開新的動態障礙物。
            - 例子：行人在機器人前突然出現，機器人原地轉圈等待行人離開。
        - **Clear Costmap Recovery**：
            - 清除感測器誤檢測到的動態障礙物數據，避免假障礙物影響導航。
            - 例子：雷射雷達錯誤檢測到地面反射光作為障礙物，清除後重新判斷環境。
    
    ---
    
    ### **4. 提升導航的穩健性**
    
    - **描述**：避免因短暫問題（如感測器數據波動或小障礙物）使導航系統停止。
    - **對應動作**：
        - **Clear Costmap Recovery**：
            - 清理誤檢測的障礙物，確保導航系統正常運行。
            - 例子：小塵埃或光線干擾使感測器誤判，清除後恢復導航。
        - **Replanning**：
            - 重新規劃路徑，確保導航系統能快速適應新的環境狀況。
            - 例子：感測器數據更新後，重新計算最佳路徑。

---

## Nav2 and TF
- TF in Nav2的基本架構
    
    ```mermaid
    flowchart LR
        M([map]) --> O([odom]) --> B([base_link]) --> S([base_scan])
    ```
    
- `map`: GPS || `odom`: [里程計]實際行駛的情況
    
    ```mermaid
    flowchart BT
        M([map]) -- 長期精準的位置 --> B([base_footprint])
        O([odom]) -- 短期平滑的位置 --> B
    ```
    
    - The `map` frame is used to maintain a precise location in the long term.
    - The `odom` frame is used to provide a smooth and consistent location in the short term.
