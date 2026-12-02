---
title: "同場加映：Lifecycle and Component"
description: "把 Lifecycle node 打包成 Component"
---

- 改成lifecycle
    
    ```cpp
    #include "rclcpp/rclcpp.hpp"
    #include "components_cpp/number_publisher.hpp"
    #include "rclcpp_lifecycle/lifecycle_node.hpp"
    
    using namespace std::chrono_literals;
    
    using LifecycleCallbackReturn = 
        rclcpp_lifecycle::node_interfaces::LifecycleNodeInterface::CallbackReturn;
    
    namespace lifecycle_namespace {
    
    class NumberLifeCyclePublisher : public rclcpp_lifecycle::LifecycleNode
    {
    public:
        explicit NumberLifeCyclePublisher(const rclcpp::NodeOptions &options)
            : rclcpp_lifecycle::LifecycleNode("number_publisher", options), number_(2)
        {
            RCLCPP_INFO(this->get_logger(), "Number publisher node created.");
        }
    
        LifecycleCallbackReturn configure(const rclcpp_lifecycle::State & /*previous_state*/)
        {
            RCLCPP_INFO(this->get_logger(), "Configuring...");
    
            // 創建 LifecyclePublisher
            number_publisher_ = this->create_publisher<example_interfaces::msg::Int64>("number", 10);
    
            // 創建定時器，但不啟動
            number_timer_ = this->create_wall_timer(
                1000ms, [this]() { publishNumber(); });
            number_timer_->cancel(); // 初始狀態下停止定時器
    
            RCLCPP_INFO(this->get_logger(), "Configured successfully.");
            return LifecycleCallbackReturn::SUCCESS;
        }
    
        LifecycleCallbackReturn activate(const rclcpp_lifecycle::State & /*previous_state*/)
        {
            RCLCPP_INFO(this->get_logger(), "Activating...");
            number_publisher_->on_activate(); // 激活 Publisher
            number_timer_->reset();           // 啟動定時器
            RCLCPP_INFO(this->get_logger(), "Activated successfully.");
            return LifecycleCallbackReturn::SUCCESS;
        }
    
        LifecycleCallbackReturn deactivate(const rclcpp_lifecycle::State & /*previous_state*/)
        {
            RCLCPP_INFO(this->get_logger(), "Deactivating...");
            number_publisher_->on_deactivate(); // 停用 Publisher
            number_timer_->cancel();            // 停止定時器
            RCLCPP_INFO(this->get_logger(), "Deactivated successfully.");
            return LifecycleCallbackReturn::SUCCESS;
        }
    
        LifecycleCallbackReturn cleanup(const rclcpp_lifecycle::State & /*previous_state*/)
        {
            RCLCPP_INFO(this->get_logger(), "Cleaning up...");
            number_publisher_.reset(); // 釋放 Publisher
            number_timer_.reset();     // 釋放定時器
            RCLCPP_INFO(this->get_logger(), "Cleaned up successfully.");
            return LifecycleCallbackReturn::SUCCESS;
        }
    
        LifecycleCallbackReturn shutdown(const rclcpp_lifecycle::State & /*previous_state*/)
        {
            RCLCPP_INFO(this->get_logger(), "Shutting down...");
            number_publisher_.reset();
            number_timer_.reset();
            RCLCPP_INFO(this->get_logger(), "Shutdown completed.");
            return LifecycleCallbackReturn::SUCCESS;
        }
    
    private:
        void publishNumber()
        {
            auto msg = example_interfaces::msg::Int64();
            msg.data = number_;
            RCLCPP_INFO(this->get_logger(), "Publishing: %d", msg.data);
            number_publisher_->publish(msg);
        }
    
        const int64_t number_ = 2;
        rclcpp_lifecycle::LifecyclePublisher<example_interfaces::msg::Int64>::SharedPtr number_publisher_;
        rclcpp::TimerBase::SharedPtr number_timer_;
    };
    
    } // namespace my_namespace
    // 註冊 NumberPublisher 節點為 Component
    #include "rclcpp_components/register_node_macro.hpp"
    RCLCPP_COMPONENTS_REGISTER_NODE(lifecycle_namespace::NumberLifeCyclePublisher)
    
    ```
    
- `CMakeLists.txt` 加入新的component
    
    ```cmake
    cmake_minimum_required(VERSION 3.8)
    project(components_cpp)
    
    if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
      add_compile_options(-Wall -Wextra -Wpedantic)
    endif()
    
    # find dependencies
    find_package(ament_cmake REQUIRED)
    find_package(rclcpp REQUIRED)
    find_package(rclcpp_components REQUIRED)
    find_package(rclcpp_lifecycle REQUIRED)
    find_package(example_interfaces REQUIRED)
    
    include_directories(include)
    
    # component 1
    add_library(number_pub_component SHARED src/number_publisher.cpp)
    ament_target_dependencies(number_pub_component rclcpp rclcpp_components example_interfaces)
    # register component
    rclcpp_components_register_nodes(number_pub_component "my_namespace::NumberPublisher")
    
    # component 2
    add_library(number_lifecycle_component SHARED src/lifecycle_number.cpp)
    ament_target_dependencies(number_lifecycle_component rclcpp rclcpp_components example_interfaces rclcpp_lifecycle)
    # register component
    rclcpp_components_register_nodes(number_lifecycle_component "lifecycle_namespace::NumberLifeCyclePublisher")
    
    add_executable(manual_composition src/manual_composition.cpp src/node1.cpp src/node2.cpp)
    ament_target_dependencies(manual_composition rclcpp)
    
    install(TARGETS
      number_pub_component
      number_lifecycle_component
      ARCHIVE DESTINATION lib
      LIBRARY DESTINATION lib
      RUNTIME DESTINATION bin
    )
    
    install(TARGETS
      manual_composition
      DESTINATION lib/${PROJECT_NAME}/
    )
    
    ament_package()
    
    ```

### 指令執行Component

```cpp
//terimal 1
colcon build --packages-select components_cpp
source install/setup.bash

//terminal 2
ros2 run rclcpp_components component_container //開啟Component Manager

//terminal 3
ros2 component load /ComponentManager components_cpp lifecycle_namespace::NumberLifeCyclePublisher

//terminal 4 for lifecycle
ros2 lifecycle nodes
ros2 lifecycle set /number_publisher configure
ros2 lifecycle set /number_publisher activate 

```

1. terminal 4 for lifecycle，轉移狀態成功的畫面
    
    ![終端機依序執行 configure 與 activate，狀態轉移成功](../../../assets/advanced/lifecycle-component/lifecycle-set.png)
    
2. terminal 2 顯示以下畫面，代表成功。
    
    ![component_container 載入 NumberLifeCyclePublisher 的輸出](../../../assets/advanced/lifecycle-component/component-container.png)

---

### Launch File with Component

⭐ lifecycle的轉移狀態，不要寫進launch file裡面。

⭐ 直接把指令寫進XML File最快。

- `lifecycle_number.launch.xml` in `src/my_robot_launch` folder :
    
    ```xml
    <launch>
        <!-- 啟動 Component 容器 -->
        <node
            pkg="rclcpp_components"
            exec="component_container"
            name="my_container"
            output="screen" />
    
        <!-- 等待 Component 容器完全啟動 -->
        <executable
            cmd="sleep 2"
            output="screen" />
    
        <!-- 加載 Lifecycle Component -->
        <executable
            cmd="ros2 component load /my_container components_cpp lifecycle_namespace::NumberLifeCyclePublisher -r __node:=number_publisher"
            output="screen" />
    </launch>
    
    ```
    
- 執行過程與結果
    
    ```bash
    # terminal 1
    colcon build --packages-select my_robot_launch
    source ~/.bashrc
    ros2 launch my_robot_launch lifecycle_number.launch.xml
    
    # terminal 2 
    # 設定lifecycle的狀態
    ros2 lifecycle nodes
    ros2 lifecycle get /number_publisher
    ros2 lifecycle set /number_publisher activate
    ```
    
    - lifecycle狀態設定的結果圖
        
        ![用 ros2 lifecycle 查詢與設定 number_publisher 狀態的結果](../../../assets/advanced/lifecycle-component/lifecycle-states.png)
