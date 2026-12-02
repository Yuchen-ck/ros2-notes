---
title: "URDF 與 STL 檔"
description: "在 URDF 中載入 STL 模型"
---

- 專案檔案樹
    
    ```text
    ARDUINO_ROBOT_DESCRIPTION
    ├── .vscode/
    ├── include/
    ├── meshes/ #3D File
    │   ├── base_plate.STL
    │   ├── basement.STL
    │   ├── claw_support.STL
    │   ├── forward_drive_arm.STL
    │   ├── horizontal_arm.STL
    │   ├── left_finger.STL
    │   ├── link.STL
    │   ├── plate.STL
    │   ├── right_finger.STL
    │   ├── round_plate.STL
    │   ├── servo_plate.STL
    │   ├── triangular_link.STL
    │   └── vertical_drive_arm.STL
    ├── src/
    ├── urdf/ #URDF
    │   └── arduinobot_urdf.xacro
    ├── CMakeLists.txt
    └── package.xml
    ```
    
- `arduinobot_urdf.xacro`
    
    ```xml
    <robot xmlns:xacro="http://www.ros.org/wiki/xacro" name="arduinobot">
      
      <link name="world"/>
      
      <link name="base_link">
        <visual>
          <origin rpy="0 0 0" xyz="0 0 0"/>
          <geometry>
            <mesh filename="package://arduino_robot_description/meshes/basement.STL" scale="0.01 0.01 0.01"/>
          </geometry>
        </visual>
      </link>
    
      <joint name="virtual_joint" type="fixed">
        <parent link="world"/>
        <child link="base_link"/>
        <origin rpy="0 0 0" xyz="0 0 0"/>
      </joint>
    
    </robot>
    ```

### 執行urdf

- install package
    
    ```bash
    sudo apt-get install ros-humble-urdf-tutorial
    ```
    
- `urdf`一定是**絕對路徑。**⭐⭐⭐
    
    ```bash
    # 電腦 A
    ros2 launch urdf_tutorial display.launch.py model:=/home/user/arduino_ws/src/arduino_robot_description/urdf/arduinobot_urdf.xacro
    
    # 電腦 B
    ros2 launch urdf_tutorial display.launch.py model:=/home/user/arduinobot_ws/src/arduinobot_description/urdf/arduinobot.urdf.xacro
    ```
