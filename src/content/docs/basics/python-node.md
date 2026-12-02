---
title: "Python 節點寫法"
description: "用 rclpy 寫第一個 node，以及 setup.py 的設定"
---

## create node
1. simple version
    
    ```python
    import rclpy
    
    from rclpy.node import Node
    # 從 rclpy.node 匯入 Node 類別，用於建立 ROS 2 節點
    
    def main(args=None):
        rclpy.init(args=args)
     # 初始化 ROS 2 通訊，args 用來傳遞命令列參數
    
        node = Node("py_test")     # 創建一個名為 "py_test" 的節點
    
        node.get_logger().info("Hello ROS2")
        # 使用節點的日誌功能輸出訊息 "Hello ROS2"
    
        rclpy.shutdown()
        # 關閉 ROS 2 通訊
    
    if __name__ == "__main__":
        main()
        # 如果是主程式，則執行 main() 函數
    
    ```
    
2. `OOP` version
    - course template
        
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

    ```python
    import rclpy
    from rclpy.node import Node
    
    # 定義自訂的 Node 類別，繼承自 Node
    class PyTestNode(Node):
        def __init__(self):
            super().__init__("py_test")  # 初始化父類別並指定節點名稱
            self.get_logger().info("Hello ROS2")  # 使用日誌功能輸出訊息
    
    def main(args=None):
        rclpy.init(args=args)  # 初始化 ROS 2 通訊
        node = PyTestNode()  # 創建 PyTestNode 節點的實例
        rclpy.spin(node)  # 保持節點運行並處於持續監聽狀態
        node.destroy_node()  # 銷毀節點並釋放資源
        rclpy.shutdown()  # 關閉 ROS 2 通訊
    
    if __name__ == "__main__":
        main()
    
    ```

## setup node ⇒ `setup.py`

`setup.py` 主要用於指定套件的元數據和安裝配置，使 ROS 2 知道如何構建和運行這個套件。

- 重要部分解釋
    
    ```python
    from setuptools import find_packages, setup
    
    package_name = 'my_py_pkg'
    
    setup(
        name=package_name,  # 套件名稱
        version='0.0.0',  # 套件版本
        packages=find_packages(exclude=['test']),  # 自動尋找包含的 Python 套件
        data_files=[
            ('share/ament_index/resource_index/packages',
                ['resource/' + package_name]),  # 資料檔案
            ('share/' + package_name, ['package.xml']),  # package.xml 檔案
        ],
        install_requires=['setuptools'],  # 安裝所需的 Python 套件
        zip_safe=True,
        maintainer='yuchen',  # 維護者名稱
        maintainer_email='yuchen@todo.todo',  # 維護者的電子郵件
        description='TODO: Package description',  # 套件描述
        license='TODO: License declaration',  # 套件的授權條款
        tests_require=['pytest'],  # 測試所需的套件
       entry_points={
        'console_scripts': [
            'run_my_node = my_py_pkg.my_first_node:main',
        ],
    },
    )
    ```
    
- 要讓 ROS 2 能夠使用 `ros2 run` 指令來執行您的 Node，需要將 Node 的入口點添加到 `entry_points` 區域。例如，如果您有一個名為 `my_first_node.py` 的節點腳本，您可以這樣定義：
    
    ```python
    entry_points={
        'console_scripts': [
            'run_my_node = my_py_pkg.my_first_node:main',
            # run_my_node:   node name
            # my_py_pkg  :   package name
            # my_first_node: Python file name(my_first_node.py)
            # main: implement function
        ],
    },
    
    ```

## run the node

```bash
# 第一個terminal
cd ~/ros2_ws
colcon build --packages-select my_py_pkg --symlink-install

# 第二個terminal
source ~/.bashrc
ros2 run my_py_pkg run_my_node

# 1106: 可以colcon build 但不能ros2 run -> package.xml 文件有問題!
```

- `setup.py` 是用來配置和安裝您的 ROS 2 Python 套件的。
- 您需要在 `entry_points` 區域內定義節點的入口點，這樣才能使用 `ros2 run` 來執行節點。
- 設定完成後，記得在工作空間的根目錄下執行 `colcon build` 來構建套件。
