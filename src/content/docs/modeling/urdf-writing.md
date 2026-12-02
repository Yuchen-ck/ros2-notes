---
title: "URDF 文件撰寫"
description: "link、四種常用 joint，到畫出一台完整的車"
---

<http://wiki.ros.org/urdf/XML>

## Writing URDF File
- 開始寫XML
    
    ```xml
    <?xml version="1.0"?>
    <!-- 定義機器人的根標籤，名稱為 "my_robot" -->
    <robot name="my_robot">
    
      <!-- 定義一個連桿（link），名稱為 "base_link" -->
      <link name="base_link">
        
        <!-- 定義該連桿的可視化屬性 -->
        <visual>
          
          <!-- 幾何形狀定義：一個長方體，尺寸為 0.6 x 0.4 x 0.2 -->
          <geometry>
            <box size="0.6 0.4 0.2" />
          </geometry>
          
          <!-- 定義該連桿的位姿（相對於世界座標系的原點） -->
          <origin xyz="0 0 0" rpy="0 0 0" />
          
        </visual>
      </link>
    
    </robot>
    ```

---

## Running the URDF File
- 啟用，model後面必須接`絕對路徑`

```bash
ros2 launch urdf_tutorial display.launch.py model:=/home/user/my_robot.urdf
```

---

## 嫁接不同元件的方法
- 建立各自的元件(link)
    
    ```xml
      <link name="base_link">
            <visual>
            <geometry>
                <box size="0.6 0.4 0.2" />
            </geometry>
            <origin xyz="0 0 0.1" rpy="0 0 0" />
            
            <material name="blue" />
            
            </visual>
        </link>
    
        <link name="second_link">
            <visual>
            <geometry>
                <cylinder radius="0.1" length="0.2" />
            </geometry>
            <origin xyz="0 0 0.1" rpy="0 0 0" />
            <material name="grey" />
            </visual>
        </link>
    ```
    
- 1\. Fixed Joint (固定)
    - 將兩個link固定在一起，沒有相對運動。
        
        ```xml
        <joint name="base_second_joint" type="fixed">
        	<parent link="base_link" />
        	<child link="second_link" />
        	<origin xyz="0 0 0.2" rpy="0 0 0" />
        </joint>
        ```
        
    - 完整的XML碼
        
        ```xml
        <?xml version="1.0"?>
        <robot name="my_robot">
        
            <material name="blue">
                <color rgba="0 0 0.5 1" />
            </material>
        
            <material name="grey">
                <color rgba="0.5 0.5 0.5 1" />
            </material>
        
            <material name="green">
                <color rgba="0 0.5 0 1" />
            </material>
        
            <link name="base_link">
                <visual>
                <geometry>
                    <box size="0.6 0.4 0.2" />
                </geometry>
                <origin xyz="0 0 0.1" rpy="0 0 0" />
                
                <material name="blue" />
                
                </visual>
            </link>
        
            <link name="second_link">
                <visual>
                <geometry>
                    <cylinder radius="0.1" length="0.2" />
                </geometry>
                <origin xyz="0 0 0.1" rpy="0 0 0" />
                <material name="grey" />
                </visual>
            </link>
        
            <joint name="base_second_joint" type="fixed">
                <parent link="base_link" />
                <child link="second_link" />
                <origin xyz="0 0 0.2" rpy="0 0 0" />
            </joint>
        
        </robot>
        ```
        
- 2\. Revolute Joint (有限制的旋轉)
    - 允許繞指定軸旋轉的關節，具有運動範圍（限制角度）。
    - **機械臂**中的**旋轉關節**。
        
        ```xml
        <joint name="base_second_joint" type="revolute">
          <parent link="base_link" />
          <child link="second_link" />
          <origin xyz="0 0 0.2" rpy="0 0 0" />
          <axis xyz="0 0 1"/> <!-- 繞Z軸旋轉 -->
          <limit lower="-1.57" upper="1.57" effort="10.0" velocity="1.0"/> <!--限制條件-->
        </joint>
        ```
        
    - 完整的XML碼
        
        ```xml
        <?xml version="1.0"?>
        <robot name="my_robot">
        
            <material name="blue">
                <color rgba="0 0 0.5 1" />
            </material>
        
            <material name="grey">
                <color rgba="0.5 0.5 0.5 1" />
            </material>
        
            <material name="green">
                <color rgba="0 0.5 0 1" />
            </material>
        
            <link name="base_link">
                <visual>
                <geometry>
                    <box size="0.6 0.4 0.2" />
                </geometry>
                <origin xyz="0 0 0.1" rpy="0 0 0" />
                
                <material name="blue" />
                
                </visual>
            </link>
        
            <link name="second_link">
                <visual>
                <geometry>
                    <cylinder radius="0.1" length="0.2" />
                </geometry>
                <origin xyz="0 0 0.1" rpy="0 0 0" />
                <material name="grey" />
                </visual>
            </link>

            <joint name="base_second_joint" type="revolute">
                <parent link="base_link" />
                <child link="second_link" />
                <origin xyz="0 0 0.2" rpy="0 0 0" />
                <axis xyz="0 0 1"/> <!-- 繞Z軸旋轉 -->
                <limit lower="-1.57" upper="1.57" effort="10.0" velocity="1.0"/>
            </joint>

        </robot>
        
        ```
        
- 3\. Continuous Joint (無限制的旋轉)(輪子)
    - 允許繞指定軸旋轉的關節，沒有角度限制，可以一直轉。
    - **輪子**
        
        ```xml
        <joint name="continuous_joint" type="continuous">
          <parent link="link1"/>
          <child link="link2"/>
          <origin xyz="0 0 0.2" rpy="0 0 0" />
          <axis xyz="0 0 1"/> <!-- 繞Z軸旋轉且沒有限制條件 -->
        </joint>
        ```
        
    - 完整的XML碼
        
        ```xml
        <?xml version="1.0"?>
        <robot name="my_robot">
        
            <material name="blue">
                <color rgba="0 0 0.5 1" />
            </material>
        
            <material name="grey">
                <color rgba="0.5 0.5 0.5 1" />
            </material>
        
            <material name="green">
                <color rgba="0 0.5 0 1" />
            </material>
        
            <link name="base_link">
                <visual>
                    <geometry>
                        <box size="0.6 0.4 0.2" />
                    </geometry>
                    <origin xyz="0 0 0.1" rpy="0 0 0" />
                    <material name="blue" />
                </visual>
            </link>
        
            <link name="second_link">
                <visual>
                    <geometry>
                        <cylinder radius="0.1" length="0.2" />
                    </geometry>
                    <origin xyz="0 0 0.1" rpy="0 0 0" />
                    <material name="grey" />
                </visual>
            </link>
        
            <joint name="continuous_joint" type="continuous">
                <parent link="base_link"/>
                <child link="second_link"/>
                <origin xyz="0 0 0.2" rpy="0 0 0" />
                <axis xyz="0 0 1"/> <!-- 繞Z軸旋轉且沒有限制條件 -->
            </joint>
        
        </robot>
        ```
        
- 4\. Prismatic Joint (有限制的平移)
    - 允許沿指定軸平移的關節，具有運動範圍限制。
    - 用於**滑動關節**，例如線性致動器。
        
        ```xml
         <joint name="prismatic_joint" type="prismatic">
            <parent link="base_link"/>
            <child link="second_link"/>
            <origin xyz="0 0 0.2" rpy="0 0 0" />
            <axis xyz="1 0 0"/> <!-- 沿X軸平移 -->
            <limit lower="0.0" upper="0.5" effort="10.0" velocity="1.0"/> <!-- 限制條件 -->
        </joint>
        ```
        
    - 完整的XML碼
        
        ```xml
        <?xml version="1.0"?>
        <robot name="my_robot">
        
            <material name="blue">
                <color rgba="0 0 0.5 1" />
            </material>
        
            <material name="grey">
                <color rgba="0.5 0.5 0.5 1" />
            </material>
        
            <material name="green">
                <color rgba="0 0.5 0 1" />
            </material>
        
            <link name="base_link">
                <visual>
                    <geometry>
                        <box size="0.6 0.4 0.2" />
                    </geometry>
                    <origin xyz="0 0 0.1" rpy="0 0 0" />
                    <material name="blue" />
                </visual>
            </link>
        
            <link name="second_link">
                <visual>
                    <geometry>
                        <cylinder radius="0.1" length="0.2" />
                    </geometry>
                    <origin xyz="0 0 0.1" rpy="0 0 0" />
                    <material name="grey" />
                </visual>
            </link>
        
            <joint name="prismatic_joint" type="prismatic">
                <parent link="base_link"/>
                <child link="second_link"/>
                <origin xyz="0 0 0.2" rpy="0 0 0" />
                <axis xyz="1 0 0"/> <!-- 沿X軸平移 -->
                <limit lower="0.0" upper="0.5" effort="10.0" velocity="1.0"/> <!-- 限制條件 -->
            </joint>
        
        </robot>
        
        ```
        
- 還有Floating Joint 和 Planar Joint

---

## 作業: 用URDF文件，繪製出一台完整的車車
- 先從如何把輪子調整到正確的位置開始!
    - 11/22: 把圖繪出來就懂了!

---

- **`base_footprint` 的實際作用**：
    - 它作為機器人的主基準坐標系，不直接渲染幾何結構，但作為整個機器人模型的根節點。
    - 它與 `base_link` 用固定關節 (`fixed`) 連接，因此無論機器人的其他部件如何運動，`base_footprint` 都保持靜止。

在 `RViz` 顯示中，`base_footprint` 常作為 `RViz` 的**固定框架（Fixed Frame）**，以便能穩定地顯示機器人的整體狀態。

---

作業解答

```xml
<?xml version="1.0"?>
<robot name="my_robot">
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

    <!-- 底座 -->
    <link name="base_link">
        <visual>
            <geometry>
                <box size="0.6 0.4 0.2" />
            </geometry>
            <origin xyz="0 0 0.1" rpy="0 0 0" />
            <material name="blue" />
        </visual>
    </link>

    <!-- 右輪 -->
    <link name="right_wheel_link">
        <visual>
            <geometry>
                <cylinder radius="0.1" length="0.05" />
            </geometry>
            <origin xyz="0 0 0" rpy="1.57 0 0" />
            <material name="grey" />
        </visual>
    </link>

    <!-- 右輪連接 -->
    <joint name="base_right_wheel_joint" type="continuous">
        <parent link="base_link" />
        <child link="right_wheel_link" />
        <origin xyz="-0.15 -0.225 0" rpy="0 0 0" />
        <axis xyz="0 1 0" />
    </joint>

    <!-- 左輪 -->
    <link name="left_wheel_link">
        <visual>
            <geometry>
                <cylinder radius="0.1" length="0.05" />
            </geometry>
            <origin xyz="0 0 0" rpy="1.57 0 0" />
            <material name="grey" />
        </visual>
    </link>

    <!-- 左輪連接 -->
    <joint name="base_left_wheel_joint" type="continuous">
        <parent link="base_link" />
        <child link="left_wheel_link" />
        <origin xyz="-0.15 0.225 0" rpy="0 0 0" />
        <axis xyz="0 1 0" />
    </joint>

    <!-- 腳輪 -->
    <link name="caster_wheel_link">
        <visual>
            <geometry>
                <sphere radius="0.05" />
            </geometry>
            <origin xyz="0 0 0" rpy="0 0 0" />
            <material name="grey" />
        </visual>
    </link>

    <!-- 腳輪連接 -->
    <joint name="base_caster_wheel_joint" type="fixed">
        <parent link="base_link" />
        <child link="caster_wheel_link" />
        <origin xyz="0.2 0 -0.05" rpy="0 0 0" />
    </joint>

    <link name="base_footprint" />

    <joint name="base_joint" type="fixed">
        <parent link="base_footprint" />
        <child link="base_link" />
        <origin xyz="0 0 0.1" rpy="0 0 0" />
    </joint>

</robot>
```

[URDF 與 STL 檔](../../modeling/urdf-stl/)
