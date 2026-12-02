---
title: "Gazebo"
description: "慣性、碰撞、plugin，以及把手臂裝上車"
---

- RViz: 不是模擬器，只是個視覺化/Debug工具。
- Gazebo: 3D模擬工具
    
    ```mermaid
    flowchart LR
        subgraph G[Gazebo]
            A[Control plugin]
            B[Joint state publisher plugin]
        end
        G <--> X([gazebo_ros])
        subgraph R[ROS 環境]
            J["/joint_states"] --> P([robot_state_publisher])
            U[URDF] --> P
            P --> T["/tf"]
        end
        X <--> R
    ```
    
    - 學習寫bridge: `gazebo_ros`

---

## Add Inertia Tags in the URDF

<https://wiki.ros.org/urdf/Tutorials/Adding%20Physical%20and%20Collision%20Properties%20to%20a%20URDF%20Model>

- What is **Inertia(慣性)?**
    - **Inertia（慣性）** 是物理學中的一個概念，表示物體抵抗其運動狀態變化的能力。在機器人學中，慣性描述了物體對於旋轉和加速的抵抗程度，與物體的質量及質量分佈有關。在 URDF 中，**Inertia** 用於描述一個連結的慣性矩（moment of inertia）和質量中心位置，使物理引擎可以模擬機器人運動時的真實行為。

- What is **Inertia Tags in the URDF ?**
    
    在 URDF 文件中，每個機器人的連結都需要定義慣性屬性，以便在物理仿真環境中進行精確的物理計算。`<inertial>` 標籤用於描述每個連結的慣性屬性，包括以下幾個重要的子標籤：
    
    1. **質量 (`<mass>`)**：
        - 用來指定連結的質量。
        - 例如：`<mass value="1.0" />`，這裡的 `value` 是質量值（kg）。
    2. **質量中心 (`<origin>`)**：
        - 用來描述連結的質量中心相對於連結原點的位置。
        - 格式與其他的 `<origin>` 標籤相同，通常包含 `xyz` 和 `rpy` 屬性。
        - 例如：`<origin xyz="0 0 0" rpy="0 0 0" />`，表示質量中心和連結的原點重合。
    3. **慣性矩 (`<inertia>`)**：
        - 這個標籤包含了慣性矩的信息，描述連結在各個軸上的旋轉阻力。
        - 慣性矩是表示物體旋轉阻力的矩陣中的元素，包括 `ixx`, `iyy`, `izz`, `ixy`, `ixz`, 和 `iyz`。
        - 例如：`<inertia ixx="0.1" iyy="0.1" izz="0.1" ixy="0.0" ixz="0.0" iyz="0.0" />`。
    
    例子：在 URDF 中添加 Inertia 標籤
    
    ```xml
    <link name="link1">
        <visual>
            <geometry>
                <box size="1 1 1" />
            </geometry>
            <origin xyz="0 0 0.5" />
            <material name="blue" />
        </visual>
        <collision>
            <geometry>
                <box size="1 1 1" />
            </geometry>
            <origin xyz="0 0 0.5" />
        </collision>
        <inertial>
            <mass value="2.0" />
            <origin xyz="0 0 0.5" />
            <inertia ixx="0.2" iyy="0.2" izz="0.2" ixy="0.0" ixz="0.0" iyz="0.0" />
        </inertial>
    </link>
    
    ```

## 為什麼要打奇怪的公式?

- A:  Gazebo 是一個物理仿真器，當你把一個機器人或物體加到仿真中時，它需要知道該物體的物理屬性，例如：
    - 質量
    - 慣性矩
    - 幾何形狀
    
    這些物理屬性可以讓 Gazebo 計算出物體在受到力、轉矩等作用下如何運動、加速或減速。
    
    `ixx`, `iyy`, `izz` 代表物體的主軸慣性矩，這些公式能讓 Gazebo 知道物體在不同軸上的旋轉行為。具體來說：
    
    - `ixx`, `iyy`, `izz` 分別是沿著 x、y、z 軸的慣性矩。
    - `ixy`, `ixz`, `iyz` 則是描述各軸之間的耦合。
    - <https://wiki.ros.org/urdf/Tutorials/Adding%20Physical%20and%20Collision%20Properties%20to%20a%20URDF%20Model> 矩陣在這裡查
    - <https://en.wikipedia.org/wiki/List_of_moments_of_inertia#List_of_3D_inertia_tensors> 立體形狀的公式在這裡查 (11.28都在打奇怪的公式)

---

## `<collision>` 標籤: 實際碰撞時的物體形狀
- 物理引擎這個物體應該用什麼形狀來參與物理模擬和碰撞檢測。
- 當物體之間接觸或碰撞時，物理引擎（例如 Gazebo 的 ODE、Bullet、DART 等物理引擎）會使用這些定義的形狀來計算力、反作用力、摩擦等物理屬性

---

## 有趣的作業!

題目：

- 建立新的 package `my_robot_bringup`，裡面放一個會被安裝的 `launch` 資料夾
- 新增 `my_robot_gazebo.launch.xml`，啟動以下項目：
    - robot_state_publisher node
    - Gazebo 本身的 launch file（用 `<include>` 引入）
    - `spawn_entity.py` node
    - 帶設定檔的 RViz 2

- 正確解答（12/02：這份作業花了很久，不能完全依賴 GPT）
    
    ```xml
    <launch>
        <let name="urdf_path"
             value="$(find-pkg-share my_robot_description)/urdf/my_robot.urdf.xacro" />
        <let name="rviz_config_path"
             value="$(find-pkg-share my_robot_bringup)/rviz/urdf_config.rviz" />
        
        <node pkg="robot_state_publisher" exec="robot_state_publisher">
            <param name="robot_description"
                   value="$(command 'xacro $(var urdf_path)')" />
        </node>
        
        <include file="$(find-pkg-share gazebo_ros)/launch/gazebo.launch.py" />
        
        <node pkg="gazebo_ros" exec="spawn_entity.py"
              args="-topic robot_description -entity my_robot" />
        
        <node pkg="rviz2" exec="rviz2" output="screen"
              args="-d $(var rviz_config_path)" />
    </launch>
    
    ```

---

### Gazebo Plugin

<https://classic.gazebosim.org/tutorials?tut=ros_gzplugins>

```xml
<gazebo>
  <plugin name="plugin_name" filename="plugin_library.so">
    <!-- 插件配置參數 -->
  </plugin>
</gazebo>
```

- **`name`**：插件的名字（自定義名稱，用於辨識）。
- **`filename`**：插件的共享庫名稱（例如 `libgazebo_ros_joint_state_publisher.so`）。
- **配置參數**：每個插件的參數是特定的，應根據插件的文檔進行配置。

---

## 作業: 製作出一個手臂，並且與課程中的車車結合

目標：在車體上加一隻兩軸的簡單手臂，先單獨完成手臂的 URDF，再加上碰撞、慣性與 Gazebo plugin，最後用固定關節接到車體的 `base_link`。

1. 繪製出簡單的機器手臂
    - 放置多個元件之後，必須把joint連接寫完，才能模擬，不然會有錯誤!
    - `xacr檔`
        
        ```xml
        <?xml version="1.0"?>
        <robot xmlns:xacro="http://www.ros.org/wiki/xacro">
            <!-- 1. import other files -->
            <xacro:include filename="common_properties.xacro" />
        
            <xacro:property name="arm_base_length" value="0.1" />
            <xacro:property name="arm_base_width" value="0.1" />
            <xacro:property name="arm_base_height" value="0.02" />
        
            <xacro:property name="forearm_radius" value="0.02" />
            <xacro:property name="forearm_length" value="0.3" />
        
            <xacro:property name="hand_radius" value="0.02" />
            <xacro:property name="hand_length" value="0.3" />
        
            <link name="arm_base_link">
                <visual>
                    <geometry>
                        <box size="${arm_base_length} ${arm_base_width} ${arm_base_height}" />
                    </geometry>
                    <origin xyz="0 0 ${(arm_base_height / 2.0)}" rpy="0 0 0" />
                    <material name="orange" />
                </visual>
                <collision>
                    <geometry>
                        <box size="${arm_base_length} ${arm_base_width} ${arm_base_height}" />
                    </geometry>
                </collision>
                <xacro:box_inertia m="5.0" l="${arm_base_length}" w="${arm_base_width}" h="${arm_base_height}" xyz="0 0 ${(arm_base_height / 2.0)}" rpy="0 0 0" />
            </link>

            <link name="forearm_link">
                <visual>
                    <geometry>
                        <cylinder radius="${forearm_radius}" length="${forearm_length}" />
                    </geometry>
                    <origin xyz="0 0 ${forearm_length / 2.0}" rpy="0 0 0" />
                    <material name="yellow" />
                </visual>
        
                <collision>
                    <geometry>
                        <cylinder radius="${forearm_radius}" length="${forearm_length}" />
                    </geometry>
                    <origin xyz="0 0 ${forearm_length / 2.0}" rpy="0 0 0" />
                </collision>
                
                <xacro:cylinder_inertia m="0.3" r="${forearm_radius}"  h="${forearm_length}" xyz="0 0 0" rpy="$(eval pi / 2.0) 0 0" />
            </link>
        
            <link name="hand_link">
                <visual>
                    <geometry>
                        <cylinder radius="${hand_radius}" length="${hand_length}" />
                    </geometry>
                    <origin xyz="0 0 ${hand_length / 2.0}" rpy="0 0 0" />
                    <material name="orange" />
                </visual>
        
                <collision>
                    <geometry>
                        <cylinder radius="${hand_radius}" length="${hand_length}" />
                    </geometry>
                    <origin xyz="0 0 ${hand_length / 2.0}" rpy="0 0 0" />
                </collision>
                
                <xacro:cylinder_inertia m="0.3" r="${hand_radius}"  h="${hand_length}" xyz="0 0 0" rpy="$(eval pi / 2.0) 0 0" />
            </link>

            <!-- 1. Between arm base and forearm URDF Joint -->
            <joint name="arm_base_forearm_joint" type="revolute">
                <parent link="arm_base_link" />
                <child link="forearm_link" />
                <origin xyz="0 0 ${arm_base_height}" rpy="0 0 0" />
        
                <!-- Define the rotation axis of the joint-->
                <!-- For the forearm rotation, the Y-axis rotation simulates the up and down swinging motion. --> -->
                <axis xyz="0 1 0" /> 
                
                <limit lower="0" upper="${pi/2}" effort="100" velocity="100" />
                <dynamics friction="0.05" damping="0.1" />
            </joint>
        
            <!-- 2. Between forearm and hand URDF Joint -->
            <joint name="forearm_hand_joint" type="revolute">
                <parent link="forearm_link" />
                <child link="hand_link" />
                <origin xyz="0 0 ${forearm_length}" rpy="0 0 0" />
                <axis xyz="0 1 0" />
                <limit lower="0" upper="${pi/2}" effort="100" velocity="100" />
                <dynamics friction="0.05" damping="0.1" />
            </joint>
        
        </robot>
        ```
        
2. 放置Gazebo Plugin
    
    需要的兩個 plugin：

    - `joint_state_publisher`：`update_rate` 設為 10，手臂的每個關節各寫一個 `joint_name`
    - `joint_pose_trajectory`：`update_rate` 設為 2
    
    ```xml
    <gazebo>
        <plugin name="joint_state_publisher_controller"
                filename="libgazebo_ros_joint_state_publisher.so">
            <!-- Update rate in Hertz -->
            <update_rate>10</update_rate>
            <!-- Name of joints in the model whose states will be published. -->
            <joint_name>arm_base_forearm_joint</joint_name>
            <joint_name>forearm_hand_joint</joint_name>
        </plugin>
    </gazebo>
    
    <gazebo>
        <plugin name="joint_pose_trajectory_controller"
                filename="libgazebo_ros_joint_pose_trajectory.so">
            <!-- Update rate in Hz -->
            <update_rate>2</update_rate>
        </plugin>
    </gazebo>
    ```
    
    - 指令測試
        
        ```bash
        ros2 topic pub -1 /set_joint_trajectory trajectory_msgs/msg/JointTrajectory '{header:
        {frame_id: arm_base_link}, joint_names: [arm_base_forearm_joint, forearm_hand_joint], points: [ {positions: {0.3, 0.5}} ]}'
        ```
        
3. 把兩個元件合併起來
    
    ```xml
    <?xml version="1.0"?>
    <robot name="my_robot" xmlns:xacro="http://www.ros.org/wiki/xacro">
    
        <xacro:include filename="common_properties.xacro" />
        <xacro:include filename="mobile_base.xacro" />
        <xacro:include filename="mobile_base_gazebo.xacro" />
        <xacro:include filename="arm.xacro" />
        <xacro:include filename="arm_gazebo.xacro" />
    
        <joint name="mobile_base_arm_joint" type="fixed">
            <parent link="base_link" />
            <child link="arm_base_link" />
            <origin xyz="${base_length / 4.0} 0 ${base_height}" rpy="0 0 0" />
        </joint>
    
    </robot>
    ```
    
    ![view_frames 產生的 TF Tree：車體與手臂已經接在一起](../../../assets/simulation/gazebo/tf-tree-with-arm.png)
