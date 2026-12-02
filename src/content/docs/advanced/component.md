---
title: "Component"
description: "Component 與 Composition 的觀念及實作"
---

- **Component 的觀念**
    
    ## ⭐**多個 Component 組成一個 Composition**
    
    ### **1. 什麼是 Component?**
    
    - **Component** 是一個功能模組，實現了特定的邏輯功能（例如感測器數據處理或控制器）。
    - 在 **ROS 2** 中，Component 通常被實作為 **Composable Node**，並打包成動態庫（Shared Library）。
    - 特性：
        - **模組化設計**：每個 Component 都是獨立的功能單元，可重複使用。
            
            ```bash
            # 1. 啟動 Component Manager
            ros2 run rclcpp_components component_container

            # 2. 動態載入 Component
            ros2 component load /ComponentManager my_component_package MyComponent
            ```
            
        - **動態載入**：可以在執行時被動態載入或卸載到進程中。
        - **高效執行**：允許多個 Component 共享同一進程的資源（記憶體、執行緒）。
    - 如何建立一個Component?

    ### **2. 什麼是 Composition?**
    
    - **Composition** 是一種設計模式，用於將多個 **Component** 整合到同一個process中執行。
    - 目的是透過共享記憶體空間和執行環境，減少進程間的通訊開銷，提升系統效能。
    - 特性：
        - **高效能**：避免傳統跨進程通訊的序列化與反序列化。
        - **資源節省**：減少進程切換的成本。
        - **動態靈活**：支援在運行時動態載入、卸載 Component。
    - 在 ROS 2 中，Composition 通常由 **Composable Nodes** 和 **Component Manager** 共同實現
    
    ---
    
    ### Composition實現流程
    
    1. **建立 Component（Composable Node）**：
        - 每個功能模組以 **Component** 實現，並註冊為動態庫（Shared Library）。
    2. **組合 Composition**：
        - 使用 `ComponentManager` 將多個 Component 組合到同一進程中執行。
    3. **使用工具動態載入**：
        - 使用 ROS 2 的 `ros2 component` 命令列工具進行動態操作。

### **1.  編寫 Component**

```cpp
#include "rclcpp/rclcpp.hpp"
#include "components_cpp/number_publisher.hpp"

using namespace std::chrono_literals;

// 程式碼分區。
namespace my_namespace {

NumberPublisher::NumberPublisher(const rclcpp::NodeOptions &options) :
		 Node("number_publisher", options)
{
    number_ = 2;

    number_publisher_ = this->create_publisher<example_interfaces::msg::Int64>("number"
																																						    , 10);
    number_timer_ = this->create_wall_timer(1000ms,
                       std::bind(&NumberPublisher::publishNumber, this));
    RCLCPP_INFO(this->get_logger(), "Number publisher has been started.");
}

void NumberPublisher::publishNumber()
{
    auto msg = example_interfaces::msg::Int64();
    msg.data = number_;
    number_publisher_->publish(msg);
}

} // namespace my_namespace

// 註冊 NumberPublisher 節點為 Component
#include "rclcpp_components/register_node_macro.hpp"
RCLCPP_COMPONENTS_REGISTER_NODE(my_namespace::NumberPublisher)
```

### **2. 建立** `CMakeLists.txt` **設定**

- 在 `CMakeLists.txt` 中進行以下設置，確保 Component 能夠作為動態庫編譯。
    
    必要設定
    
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
    find_package(example_interfaces REQUIRED)
    
    include_directories(include)
    
    # component
    add_library(number_pub_component SHARED src/number_publisher.cpp)
    ament_target_dependencies(number_pub_component rclcpp rclcpp_components example_interfaces)
    # register component
    rclcpp_components_register_nodes(number_pub_component "my_namespace::NumberPublisher")
    
    add_executable(manual_composition src/manual_composition.cpp src/node1.cpp src/node2.cpp)
    ament_target_dependencies(manual_composition rclcpp)
    
    install(TARGETS
      number_pub_component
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

### **3. 編寫 Package 設定**

- 記得加rclcpp_components
    
    ```xml
    <?xml version="1.0"?>
    <package format="2">
    	...
      <depend>rclcpp_components</depend>
    </package>
    
    ```

### **4. 編譯 Package**

- 使用 `colcon` 編譯你的 Component Package：
    
    ```bash
    colcon build --packages-select components_cpp 
    ```

### **5. 測試 Component**

- 使用 Component Manager 載入並測試你的 Component：
    1. 啟動 **Component Manager**：
        
        ```bash
        ros2 run rclcpp_components component_container
        ```
        
        - 啟動後沒顯示任何字串，是正常的。
    2. 動態載入你的 Component：
        
        ```bash
        ros2 component load /ComponentManager components_cpp my_namespace::NumberPublisher
        ```

    載入成功後，終端會顯示：

    ```text
    [INFO] [<timestamp>] [my_component]: MyComponent has been created!
    ```

[同場加映：Lifecycle and Component](../../advanced/lifecycle-component/)

[補充：Launch File with Component](../../advanced/component-launch/)
