---
title: "Launch Files 同時開啟多個 Nodes"
description: "撰寫 launch file，一次啟動多個 node"
---

- `launch file`: 同時開啟多個node
- `launch file` **不能做邏輯控制**
    
    ```mermaid
    flowchart LR
        L{{一個 launch file}} --> A["camera_driver1<br/>/dev/ttyACM0, 30, true"]
        L --> B["camera_driver2<br/>/dev/ttyACM1, 60, false"]
        L --> C["led_panel1<br/>0, 0, 0"]
        L --> D["robot_news_station<br/>C3PO"]
        L --> E["其他 node<br/>各自的參數"]
    ```
    
    ⭐`學習如何撰寫Launch file`

---

1. create new package
    
    ```bash
    ros2 pkg create my_robot_bringup
    ```
    
2. 撰寫`CMakeLists.txt`
    
    ```cmake
    # 指定所需的 CMake 最低版本
    cmake_minimum_required(VERSION 3.8)
    
    # 設定專案名稱
    project(my_robot_bringup)
    
    if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
      add_compile_options(-Wall -Wextra -Wpedantic)
    endif()
    
    # 找到依賴的 ROS 2 套件
    find_package(ament_cmake REQUIRED)
    
    # 安裝 launch 資料夾到 share/${PROJECT_NAME} 目錄中
    install(DIRECTORY 
            launch
            DESTINATION  share/${PROJECT_NAME})
    
    # 定義此專案為一個 ROS 2 套件
    ament_package()
    ```
    
    - 安裝 launch 資料夾到 share/${PROJECT_NAME} 目錄中
        - **install(DIRECTORY launch)**：表示將 `launch` 資料夾及其內容包含在安裝目錄中。
        - **DESTINATION share/${PROJECT_NAME}**：指定安裝目標路徑。`share/${PROJECT_NAME}` 表示安裝目標路徑會位於 ROS 2 的安裝空間內的 `share` 資料夾下，以專案名稱（`${PROJECT_NAME}`）為資料夾名稱。例如，如果專案名稱是 `my_package`，安裝路徑將會是 `share/my_package/launch`。
3. 撰寫launch file: `number_app.launch.py`
    
    ```python
    from launch import LaunchDescription
    from launch_ros.actions import Node
    
    def generate_launch_description():
    
        ld = LaunchDescription()
    
        remap_number_topic = ("number", "my_number") # 定義一個話題重映射（remapping）元組，將 "number" 話題重新命名為 "my_number"。
        
        number_publisher_node = Node(
            package="my_py_pkg",                 # 節點所在的套件名稱。
            executable="number_publisher",       # 節點的執行檔名稱。
            name="my_number_publisher",          # 節點啟動時的名稱。
            remappings=[
                remap_number_topic               # 將 "number" 話題重新映射為 "my_number"。
            ],
            parameters=[
                {"number_to_publish": 4},        # 設定參數 "number_to_publish" 的值為 4。
                {"publish_frequency": 5.0}       # 設定參數 "publish_frequency" 的值為 5.0 秒。
            ]
        )

        number_counter_node = Node(
            package="my_cpp_pkg",                   # 節點所在的套件名稱。
            executable="number_counter",            # 節點的執行檔名稱。
            name="my_number_counter",               # 節點啟動時的名稱。
            remappings=[
                remap_number_topic,                 # 將 "number" 話題重新映射為 "my_number"。
                ("number_count", "my_number_count") # 將 "number_count" 話題重新映射為 "my_number_count"。
            ]
        )
      
        ld.add_action(number_publisher_node)
        ld.add_action(number_counter_node)
    
        return ld
    ```
    
4. 加入`my_py_pkg` and `my_cpp_pkg`這兩個packages
    
    ```xml
    <?xml version="1.0"?>
    <?xml-model href="http://download.ros.org/schema/package_format3.xsd" schematypens="http://www.w3.org/2001/XMLSchema"?>
    <package format="3">
      <name>my_robot_bringup</name>
      <version>0.0.0</version>
      <description>TODO: Package description</description>
      <maintainer email="yuchen@todo.todo">yuchen</maintainer>
      <license>TODO: License declaration</license>
    
      <buildtool_depend>ament_cmake</buildtool_depend>
    
      <exec_depend>my_py_pkg</exec_depend>
      <exec_depend>my_cpp_pkg</exec_depend>
    
      <test_depend>ament_lint_auto</test_depend>
      <test_depend>ament_lint_common</test_depend>
    
      <export>
        <build_type>ament_cmake</build_type>
      </export>
    </package>
    
    ```
    
5. `colcon build` 
    
    ```bash
    colcon build --packages-select my_robot_bringup
    ```
    
6. 執行launch file: `ros2 launch`
    
    ```bash
    ros2 launch my_robot_bringup number_app.launch.py
    ```

---

### `ros2 run`

- **用途**：用於啟動單個節點。
- **語法**：`ros2 run <package_name> <executable_name>`

### `ros2 launch`

- **用途**：用於啟動多個節點，以及配置參數、話題重映射等複雜設定。
- **語法**：`ros2 launch <package_name> <launch_file_name>`

---

Homework

- 很簡單
    
    ```python
    from launch import LaunchDescription
    from launch_ros.actions import Node
    
    def generate_launch_description():
    
        ld = LaunchDescription()
    
        # 定義 5 個 robot_news_station 節點，並設定不同的名稱
        robot_names = ["giskard", "bb8", "daneel", "jander", "c3po"]
        for name in robot_names:
            ld.add_action(
                Node(
                    package="my_py_pkg",
                    executable="robot_news_station",
                    name=f"robot_news_station_{name}",
                    parameters=[{"robot_name": name}],
                    
                )
            )
    
        # 定義 smartphone 節點，訂閱來自所有 robot_news_station 的訊息
        ld.add_action(
            Node(
                package="my_cpp_pkg",
                executable="smartphone",
                name="smartphone",
            )
        )
    
        return ld
    ```
    
    ![rqt_graph：五個 robot_news_station 同時發佈到 robot_news，由 smartphone 訂閱](../../../assets/communication/launch-files/five-stations-graph.png)
