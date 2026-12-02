---
title: "補充：Launch File with Component"
description: "用 launch file 載入 Component"
---

## Launch file with component撰寫

### 1. Python version

```python
from launch import LaunchDescription
from launch_ros.actions import ComposableNodeContainer
from launch_ros.descriptions import ComposableNode

def generate_launch_description():
    ld = LaunchDescription()

    container = ComposableNodeContainer(
        name="my_container",
        namespace="",
        package="rclcpp_components",
        executable="component_container",
        composable_node_descriptions=[
            ComposableNode(
                package="components_cpp",
                plugin="my_namespace::NumberPublisher",
                name="number_publisher_1"
            ),
            ComposableNode(
                package="components_cpp",
                plugin="my_namespace::NumberPublisher",
                name="number_publisher_2"
            )
        ]
    )

    ld.add_action(container)

    return ld

```

### 2. XML Version

```xml
<launch>
    <node pkg="rclcpp_components" exec="component_container" name="my_container" />
    <executable cmd="ros2 component load /my_container components_cpp 
                     my_namespace::NumberPublisher -r __node:=number_publisher_1"
                output="screen" />
    <executable cmd="ros2 component load /my_container components_cpp 
                     my_namespace::NumberPublisher -r __node:=number_publisher_2"
                output="screen" />
</launch>
```

## 執行方式

```bash
#terminal 1
colcon build --packages-select my_robot_launch
source ~/.bashrc

#terminal 2
ros2 launch my_robot_launch lifecycle_number.launch.xml
```
