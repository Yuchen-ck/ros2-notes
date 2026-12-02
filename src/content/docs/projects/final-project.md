---
title: "期末專案（C++）"
description: "用 Action、Lifecycle、Component 控制 Turtlesim"
---

- 作業說明
    
    需要完成的步驟如下。
    
1. 啟動Turtlesim，生成/刪除烏龜，創建代碼基礎（C++ 節點）。
    
    ```bash
    
    ros2 run turtlesim turtlesim_node 
    ```
    
    [Step 1：Turtlesim 與 Service](../../projects/step-1/)
    
2. 建立一個 Action Server (MoveTurtle)，目標為：`linear_vel_x`（線速度）、`angular_vel_z`（角速度）、`duration`（持續時間）。
    
    :::tip[說明]    
    目的： 建立一個 ROS 2 行動伺服器 (Action Server)，讓烏龜根據接收到的速度指令 (linear_vel_x 和 angular_vel_z) 和持續時間 (duration_sec) 進行移動。
    
    - **服務客戶端**：
        - `Spawn`：生成烏龜。
        - `Kill`：移除烏龜。
    - **行動伺服器**：接受目標指令，控制烏龜移動。
    - **消息發布**：透過 `/cmd_vel` 話題發送速度指令讓烏龜運動。
    - **取消請求**：支援在運動中途取消目標。
    :::
    
    [Step 2：用 Action 移動烏龜](../../projects/step-2/)
    
3. 將節點轉換為 Lifecycle Node，並能夠激活/停用 Action Server。
    
    [Step 3：Lifecycle](../../projects/step-3/)
    
    ```bash
     	ros2 run final_project action_lifecycle --ros-args -p turtle_name:=abc
    ```
    
4. 將節點轉換為 Component。

5. 創建 XML Launch 文件。
6. **（額外挑戰）**：將代碼改編為 TurtleBot3 在 Gazebo 模擬中的版本。

[Step 4：打包成 Component](../../projects/step-4/)
