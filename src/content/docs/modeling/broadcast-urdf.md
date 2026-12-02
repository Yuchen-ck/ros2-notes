---
title: "用 Launch file 廣播 URDF"
description: "robot_state_publisher、launch file 與 Xacro"
---

## Run the Robot State Publisher with URDF in the Terminal (Command Line)
- structure
    
    ```mermaid
    flowchart LR
        J["/joint_states"] --> R([robot_state_publisher])
        U[URDF] --> R
        R --> T["/tf"]
        T --> O(["其他 node<br/>move_base、move_group、自己的程式"])
    ```
    
- terminal 1
    
    ```bash
    ros2 run robot_state_publisher robot_state_publisher --ros-args -p robot_description:="$(xacro my_robot.urdf)"
    ```
    
    - 啟動`robot_state_publisher`節點，用於：
        1. 從機器人模型文件（`URDF` 或經過 `xacro` 處理的文件）中讀取機器人的靜態描述。
        2. 根據關節狀態（來自 `/joint_states`）計算機器人各連接件的相對位置（`tf`）。
        3. 將計算結果以 `tf` 格式發佈到 `/tf` 話題。
- terminal 2
    
    ```bash
    ros2 run joint_state_publisher_gui joint_state_publisher_gui
    ```
    
    - 啟動`joint_state_publisher_gui`節點，提供一個圖形化界面，用於：
        1. 手動調整機器人的關節狀態（例如旋轉或平移）。
        2. 發佈關節的即時數據到 `/joint_states` 話題。
    
- terminal 3
    
    ```bash
     ros2 run rviz2 rviz2
    ```
    
    - 啟動 `RViz 2`，用於可視化機器人的模型和運動狀態。
        
        ![RViz 2 顯示藍色車體與輪子](../../../assets/modeling/broadcast-urdf/rviz-first-load.png)

---

## Create a Robot Description Package to Install the URDF
- In  `ros2_ws/src`, create a folder called `my_robot_description.`
    
    ```bash
    ros2 pkg create my_robot_description
    ```
    
- Delete `src` and `install` folder , and create `urdf` folder
    
    `my_robot.urdf` is in the `urdf` folder.
    
- Same as custom interfaces
    - `package.xml`：定義 package 的元數據（如名稱、版本、依賴）。
    - `CMakeLists.txt`：配置構建和安裝過程。
- 配置流程
    - [ROS2對python的支援度有很高的提升]
    - `package.xml`
        
        ```cmake
        cmake_minimum_required(VERSION 3.8)
        project(my_robot_description)
        
        if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
          add_compile_options(-Wall -Wextra -Wpedantic)
        endif()
        
        # find dependencies
        find_package(ament_cmake REQUIRED)
        
        install(
          DIRECTORY urdf
          DESTINATION share/${PROJECT_NAME}/
        )
        
        ament_package()
        ```
        
    - `CMakeLists.txt` (11/26學習進度)
        
        ```cmake
        cmake_minimum_required(VERSION 3.8)
        project(my_robot_description)
        
        if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
          add_compile_options(-Wall -Wextra -Wpedantic)
        endif()
        
        # find dependencies
        find_package(ament_cmake REQUIRED)
        
        install(
          DIRECTORY urdf launch
          DESTINATION share/${PROJECT_NAME}/
        )
        
        ament_package()
        
        ```

---

## 撰寫launch file的方式
1. XML: `display.launch.xml`
    
    ```xml
    <launch>
        <!-- 定義 URDF 文件路徑 -->
        <let name="urdf_path" 
             value="$(find-pkg-share my_robot_description)/urdf/my_robot.urdf" />
    
        <!-- 啟動 robot_state_publisher 節點 -->
        <node pkg="robot_state_publisher" exec="robot_state_publisher">
            <param name="robot_description" value="$(command 'xacro $(var urdf_path)')" />
        </node>
    
        <!-- 啟動 joint_state_publisher_gui 節點 -->
        <node pkg="joint_state_publisher_gui" exec="joint_state_publisher_gui" />
    
        <!-- 啟動 RViz2 -->
        <node pkg="rviz2" exec="rviz2" output="screen" />
    </launch>
    ```

- 啟動launch file
    
    ```bash
    # terminal 1
    colcon build --packages-select my_robot_description
    
    #terminal 2
    source ~/.bashrc
    ros2 launch  my_robot_description display.launch.xml 
    ```
    
1. Python: `display.launch.py`
    
    ```python
    from launch import LaunchDescription
    from launch_ros.actions import Node
    from launch.substitutions import Command
    from launch_ros.parameter_descriptions import ParameterValue
    from ament_index_python.packages import get_package_share_path
    import os
    
    def generate_launch_description():
        # 定義 URDF 文件路徑
        urdf_path = os.path.join(
            get_package_share_path('my_robot_description'),
            'urdf',
            'my_robot.urdf'
        )
    
        # 定義 robot_description 參數
        robot_description = ParameterValue(Command(['xacro ', urdf_path]), value_type=str)
    
        # 啟動 robot_state_publisher 節點
        robot_state_publisher_node = Node(
            package='robot_state_publisher',
            executable='robot_state_publisher',
            parameters=[{'robot_description': robot_description}]
        )
    
        # 啟動 joint_state_publisher_gui 節點
        joint_state_publisher_gui_node = Node(
            package='joint_state_publisher_gui',
            executable='joint_state_publisher_gui'
        )
    
        # 啟動 rviz2 節點
        rviz2_node = Node(
            package="rviz2",
            executable="rviz2"
        )
    
        # 返回 LaunchDescription
        return LaunchDescription([
            robot_state_publisher_node,
            joint_state_publisher_gui_node,
            rviz2_node
        ])
    ```
    
    - 啟動launch file
        
        ```bash
        # terminal 1
        colcon build --packages-select my_robot_description
        
        #terminal 2
        source ~/.bashrc
        ros2 launch  my_robot_description display.launch.py 
        ```
        
        ![用 Python launch file 啟動後，RViz 2 中的車體模型](../../../assets/modeling/broadcast-urdf/rviz-python-launch.png)

## 作業: 保存設定好的`.rviz`，並且用launch file打開設定完成的`.rviz`檔
1. save 已經設定好的`my_robor_urdf.rviz`，建立rviz資料夾，並放入。
    
    ![my_robot_description 套件中的 rviz 與 urdf 資料夾](../../../assets/modeling/broadcast-urdf/rviz-folder.png)
    
    - save method
        1. 在 `RViz` 中完成模型設置後，點擊 **File > Save Config**。
        2. 將配置文件保存為 `.rviz` 格式（例如 `my_robot_config.rviz`）。
        3. 建議保存的文件名有意義，例如以機器人名稱命名。
2. 修改XML File 
    
    ```xml
    <launch>
        <!-- 定義 URDF 文件路徑 -->
        <let name="urdf_path" 
             value="$(find-pkg-share my_robot_description)/urdf/my_robot.urdf" />
    
        <!-- 啟動 robot_state_publisher 節點 -->
        <node pkg="robot_state_publisher" exec="robot_state_publisher" output="screen">
            <param name="robot_description" value="$(command 'xacro $(var urdf_path)')" />
        </node>
    
        <!-- 啟動 joint_state_publisher_gui 節點 -->
        <node pkg="joint_state_publisher_gui" exec="joint_state_publisher_gui" output="screen" />
    
        <!-- 啟動 RViz2 -->
        <node pkg="rviz2" exec="rviz2" output="screen"
              args="-d $(find-pkg-share my_robot_description)/rviz/my_robot_config.rviz" />
    </launch>
    ```
    
    - 為什麼<let標籤>是value(+ path)，但<node標籤>是args(+ path) ?
        1. <let標籤> 定義變量時使用 value
            - `<let>` 是用來聲明變量的標籤，類似於程式中的變數定義。
            - `value` 表示這個變量的值，它是固定的或可以通過其他函數計算出的結果。
            - 例如：
                
                ```xml
                <let name="urdf_path" value="$(find-pkg-share my_robot_description)/urdf/my_robot.urdf" />
                ```
                
                - 這裡的 `value` 表示，變量 `urdf_path` 的值是 `$(find-pkg-share my_robot_description)/urdf/my_robot.urdf`，即一個文件的完整路徑。
        2. <node標籤> 是用 args
            - `args` 是節點的屬性，用於向可執行文件傳遞命令行參數。
            - 當您啟動某個節點時，如果需要為該節點提供額外的參數（如文件路徑、設置值等），可以使用 `args`。
            - 例如：
                
                ```xml
                <node pkg="rviz2" exec="rviz2" output="screen" args="-d $(find-pkg-share my_robot_description)/rviz/my_robot_config.rviz" />
                ```
                
                - 這裡的 `args` 表示為 `rviz2` 節點傳遞一個命令行參數 `-d`，並指定配置文件的路徑。
        3. 區別簡述
            - `value` 是用於定義變量的值，**不直接與節點交互**，而是作為中間數據提供給其他標籤（如 `<node>`）使用。
            - `args` 是用於將參數直接傳遞給節點，**與啟動的節點直接相關**。
3. 修改python file
    
    ```python
    from launch import LaunchDescription
    from launch_ros.actions import Node
    from launch.substitutions import Command
    from launch_ros.parameter_descriptions import ParameterValue
    from ament_index_python.packages import get_package_share_path
    import os
    
    def generate_launch_description():
        # 定義 URDF 文件路徑
        urdf_path = os.path.join(
            get_package_share_path('my_robot_description'),
            'urdf',
            'my_robot.urdf'
        )
        
        # 定義 RViz 配置文件路徑
        rviz_config_path = os.path.join(
            get_package_share_path('my_robot_description'),
            'rviz',
            'my_robot_config.rviz'
        )
    
        # 定義 robot_description 參數
        robot_description = ParameterValue(Command(['xacro ', urdf_path]), value_type=str)
    
        # 啟動 robot_state_publisher 節點
        robot_state_publisher_node = Node(
            package='robot_state_publisher',
            executable='robot_state_publisher',
            parameters=[{'robot_description': robot_description}]
        )
    
        # 啟動 joint_state_publisher_gui 節點
        joint_state_publisher_gui_node = Node(
            package='joint_state_publisher_gui',
            executable='joint_state_publisher_gui'
        )
    
        # 啟動 rviz2 節點
        rviz2_node = Node(
            package="rviz2",
            executable="rviz2",
            output="screen",
            arguments=['-d', rviz_config_path]
        )
    
        # 返回 LaunchDescription
        return LaunchDescription([
            robot_state_publisher_node,
            joint_state_publisher_gui_node,
            rviz2_node
        ])
    ```
    
    - 寫python的體感: 定義路徑比較麻煩，而後課程會以`xml`為主。

---

## URDF and Xacro : Make URDF great again!
- Xacro: 可自定義參數, 可使用Function
1. `my_robot.urdf.xacro`:
    
    ```xml
    <?xml version="1.0"?>
    <robot name="my_robot" xmlns:xacro="http://www.ros.org/wiki/xacro">
        
        <!-- xacro import other files -->
        <xacro:include filename="common_properties.xacro" />
        <xacro:include filename="mobile_base.xacro" />
    
    </robot>
    ```
    
2. `common_properties.xacro`:
    
    ```xml
    <?xml version="1.0"?>
    <robot xmlns:xacro="http://www.ros.org/wiki/xacro">
        
        <!-- color -->
        <material name="blue">
            <color rgba="0 0 0.5 1" />
        </material>
    
        <material name="grey">
            <color rgba="0.5 0.5 0.5 1" />
        </material>
    
        <material name="green">
            <color rgba="0 0.5 0 1" />
        </material>
    
    </robot>
    
    ```
    
3. `mobile_base.xacro` :
    
    ```xml
    <?xml version="1.0"?>
    <robot xmlns:xacro="http://www.ros.org/wiki/xacro">
    
        <xacro:include filename="common_properties.xacro" />
        
        <!-- xacro custom parameters -->
        <xacro:property name="base_length" value="0.6" />
        <xacro:property name="base_width" value="0.4" />
        <xacro:property name="base_height" value="0.2" />
        <xacro:property name="wheel_radius" value="0.1" />
        <xacro:property name="wheel_length" value="0.05" />
    
        <!-- xacro custom function (wheel) -->
        <xacro:macro name="wheel_link" params="prefix">
            <link name="${prefix}_wheel_link">
                <visual>
                    <geometry>
                        <cylinder radius="${wheel_radius}" length="${wheel_length}" />
                    </geometry>
                    <origin xyz="0 0 0" rpy="$(eval pi / 2.0) 0 0" />
                    <material name="grey" />
                </visual>
            </link>
        </xacro:macro>
    
        <!-- 底座 -->
        <link name="base_link">
            <visual>
                <geometry>
                    <box size="${(base_length)} ${(base_width)} ${(base_height)}" />
                </geometry>
                <origin xyz="0 0 ${(base_height / 2.0)}" rpy="0 0 0" />
                <material name="blue" />
            </visual>
        </link>
    
        <!-- 右輪 -->
        <xacro:wheel_link prefix="right" />
    
        <!-- 右輪連接 -->
        <joint name="base_right_wheel_joint" type="continuous">
            <parent link="base_link" />
            <child link="right_wheel_link" />
            <origin xyz="${-base_length / 4.0} ${-(base_width + wheel_length) / 2.0} 0" rpy="0 0 0" />
            <axis xyz="0 1 0" />
        </joint>
    
        <!-- 左輪 -->
       <xacro:wheel_link prefix="left" />
    
        <!-- 左輪連接 -->
        <joint name="base_left_wheel_joint" type="continuous">
            <parent link="base_link" />
            <child link="left_wheel_link" />
            <origin xyz="${-base_length / 4.0}  ${(base_width + wheel_length) / 2.0} 0" rpy="0 0 0" />
            <axis xyz="0 1 0" />
        </joint>
    
        <!-- 腳輪 -->
        <link name="caster_wheel_link">
            <visual>
                <geometry>
                    <sphere radius="${(wheel_radius / 2.0)}" />
                </geometry>
                <origin xyz="0 0 0" rpy="0 0 0" />
                <material name="grey" />
            </visual>
        </link>
    
        <!-- 腳輪連接 -->
        <joint name="base_caster_wheel_joint" type="fixed">
            <parent link="base_link" />
            <child link="caster_wheel_link" />
            <origin xyz="${base_length / 3.0}  0 ${-(wheel_radius / 2.0)}" rpy="0 0 0" />
        </joint>
    
        <link name="base_footprint" />
    
        <joint name="base_joint" type="fixed">
            <parent link="base_footprint" />
            <child link="base_link" />
            <origin xyz="0 0 ${(wheel_radius)}" rpy="0 0 0" />
        </joint>
    <robot/>
    ```
