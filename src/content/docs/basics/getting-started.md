---
title: "環境設定與基本概念"
description: "ROS 2 Humble 環境、建立 package、node 與 rcl 架構"
---

- 兩年前學的是ROS1，現在要改成ROS2

## 環境變數
- 24/11/01: 先用Ubuntu 22.04 and Humble
- 使用`ROS2`之前一定要先source
    
    ```bash
    source /opt/ros/humble/setup.bash
    ```

## ros2_ws create package
- python
    
    ```bash
    ros2 pkg create my_py_pkg --build-type ament_python --dependencies rclpy
    ```
    
    - explain
        - `ros2 pkg create`：這是 ROS 2 用來創建新套件的指令，`pkg create` 表示「創建一個新套件」。
        - `my_py_pkg`：這是新套件的名稱。在此例中，套件被命名為 `my_py_pkg`。
        - `--build-type ament_python`：指定套件的構建類型為 `ament_python`，表示這個套件使用 Python 來編寫和構建。`ament_python` 是 ROS 2 的一種構建系統，用於構建基於 Python 的 ROS 2 套件。
        - `--dependencies rclpy`：指定此套件的依賴項。在此例中，`rclpy` 是這個套件的依賴項，它是 ROS 2 的 Python API 庫，使您可以用 Python 寫 ROS 2 節點。
- C++
    
    ```bash
    ros2 pkg create my_cpp_pkg --build-type ament_cmake --dependencies rclcpp
    ```
    
- build
    
    ```bash
    colcon build --packages-select my_cpp_pkg 
    ```

## new terminal

⭐ 每開一個新的 terminal 都要先執行：

```bash
source ~/.bashrc
```

## node
- (最小單位)
    
    ```mermaid
    flowchart LR
        subgraph CAM[Camera package]
            D[Camera driver] <--> I[Image processing]
        end
        subgraph MOT[Motion planning package]
            P[Path correction] --> M[Motion planning]
        end
        subgraph HW[Hardware control package]
            L[Main control loop] --> S[State publisher]
            L <--> R[Drivers]
        end
        I <--> P
        M --> L
        S --> M
        S --> P
    ```
    
- one node is responsible for only one thing.
- communicate with each other through topics, services, and parameters.
- written in `Python` , C++ …

[Python 節點寫法](../../basics/python-node/)

[C++ 節點寫法](../../basics/cpp-node/)

## python & C++ Coding style
- comparison
    
    | 功能 | Python（`setup.py`） | C++（`CMakeLists.txt`） |
    | --- | --- | --- |
    | 用途 | 配置 Python 套件的構建和安裝 | 配置 C++ 專案的構建和安裝 |
    | 使用的構建工具 | `setuptools` | `CMake` 和 `ament_cmake` |
    | 依賴項聲明 | 在 `install_requires` 中指定，如 `rclpy` | 使用 `find_package()`，如 `find_package(rclcpp)` |
    | 可執行文件聲明 | 在 `entry_points` 中聲明腳本的入口點 | 使用 `add_executable()` 指定可執行檔案 |
    | 安裝配置 | 指定 `packages` 和 `data_files` | 使用 `install()` 指定可執行檔案和其他資源的安裝路徑 |
    | 構建選項 | 不需要額外構建（使用 Python 解釋器運行） | 使用 `colcon build` 來進行構建 |
    | 專案描述 | `name`、`version`、`description` 等元數據 | `project()` 指令指定專案名稱和描述 |
    | 生成的可執行文件位置 | 不生成二進制文件（執行 Python 腳本） | 生成二進制文件，位於 `install/lib/<package_name>` |
    | 安裝和運行 | `ros2 run <package> <entry_point>` | `ros2 run <package> <executable>` |
    
- python Template
    
    ```python
    import rclpy
    from rclpy.node import Node
     
    class MyCustomNode(Node): # MODIFY NAME
        def __init__(self):
            super().__init__("node_name") # MODIFY NAME

    def main(args=None):
        rclpy.init(args=args)
        node = MyCustomNode() # MODIFY NAME
        rclpy.spin(node)
        rclpy.shutdown()

    if __name__ == "__main__":
        main()
    ```
    
- C++ Template
    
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
    
- `rcl`  : **ROS Client Library，最底層的library，由C語言構成。**
    - 通常使用 C 語言實現，以確保高效、靈活，並能在不同語言客戶端中重複使用。
    
    ```mermaid
    flowchart TD
        A[C++ 程式] --> B[rclcpp]
        C[Python 程式] --> D[rclpy]
        E[其他語言] --> F[rcl...]
        B --> G[rcl]
        D --> G
        F --> G
    ```
    
    - 在 ROS 2 中，`rcl` 是一個基礎客戶端庫，提供了 ROS 2 客戶端層的核心功能。`rcl` 層用於與底層的 `rmw`（ROS Middle-ware Interface）進行交互，並且是各種高層語言（如 C++ 和 Python）客戶端庫的基礎
        - **`rclcpp`**：C++ 客戶端庫，是基於 `rcl` 實現的 C++ 版本。
        - **`rclpy`**：Python 客戶端庫，是基於 `rcl` 實現的 Python 版本。

[重要指令整理](../../basics/commands/)

---

## turtlesim
- `teleop` 的中文是「**遠端操作**」或「**遠端遙控**」

---

[Topics 單向的通訊機制](../../communication/topics/)

[Services 雙向的通訊機制](../../communication/services/)

[Actions 長時間持續的雙向溝通](../../actions/overview/)

[Interfaces 通訊機制的訊息協定](../../communication/interfaces/)

[Lifecycle](../../advanced/lifecycle/)

[Parameters 自定義指令的參數](../../communication/parameters/)

[Launch Files 同時開啟多個 Nodes](../../communication/launch-files/)

[專案：Turtlesim](../../projects/turtlesim/)

[TF 座標系管理與轉換](../../modeling/tf/)

[URDF 文件撰寫](../../modeling/urdf-writing/)

[用 Launch file 廣播 URDF](../../modeling/broadcast-urdf/)

[Gazebo](../../simulation/gazebo/)

[Navigation（Nav2）](../../simulation/nav2/)

[Executor 執行器](../../advanced/executor/)

[Component](../../advanced/component/)

[期末專案（C++）](../../projects/final-project/)
