---
title: "C++ 節點寫法"
description: "用 rclcpp 寫第一個 node，以及 CMakeLists.txt 的設定"
---

## node coding
1. simple version
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    
    int main(int argc, char **argv) {
        rclcpp::init(argc, argv);
    
        auto node = std::make_shared<rclcpp::Node>("cpp_test");
    
        rclcpp::spin(node);
        rclcpp::shutdown();
        return 0;
    }
    
    ```
    
2. **`OOP`**
    - course template
        
        ```cpp
            #include "rclcpp/rclcpp.hpp"
             
            class MyCustomNode : public rclcpp::Node // MODIFY NAME
            {
            public:
                MyCustomNode() : Node("node_name") // MODIFY NAME
                {
                }
             
            private:
            };
             
            int main(int argc, char **argv)
            {
                rclcpp::init(argc, argv);
                auto node = std::make_shared<MyCustomNode>(); // MODIFY NAME
                rclcpp::spin(node);
                rclcpp::shutdown();
                return 0;
            }
        ```

    ```cpp
    #include "rclcpp/rclcpp.hpp"
    
    class MyNode : public rclcpp::Node {
    public:
        MyNode() : Node("cpp_test") {
            RCLCPP_INFO(this->get_logger(), "Hello Cpp Node");
            timer_ = this->create_wall_timer(
                std::chrono::seconds(1),
                std::bind(&MyNode::timerCallback, this)
            );
        }
    
    private:
        void timerCallback() {
            RCLCPP_INFO(this->get_logger(), "Hello");
        }
    
        rclcpp::TimerBase::SharedPtr timer_;
    };
    
    int main(int argc, char **argv) {
        rclcpp::init(argc, argv);
        auto node = std::make_shared<MyNode>();
        rclcpp::spin(node);
        rclcpp::shutdown();
        return
    
    ```

## setup node ⇒ `CMakeLists.txt`

```cmake
cmake_minimum_required(VERSION 3.8)
project(my_cpp_pkg)

if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
  add_compile_options(-Wall -Wextra -Wpedantic)
endif()

# find dependencies
find_package(ament_cmake REQUIRED)
find_package(rclcpp REQUIRED)

# 添加可執行檔案和源文件
add_executable(cpp_node src/my_first_node.cpp)

# 聲明節點所需的依賴項
ament_target_dependencies(cpp_node rclcpp)

# 安裝節點
install(TARGETS
  cpp_node
  DESTINATION lib/${PROJECT_NAME}
)

ament_package()

```

第一個terminal

```bash
cd ~/ros2_ws
colcon build --packages-select my_cpp_pkg
```

第二個terminal

```bash
source ~/.bashrc
source install/setup.bash
ros2 run my_cpp_pkg cpp_node
```

---
