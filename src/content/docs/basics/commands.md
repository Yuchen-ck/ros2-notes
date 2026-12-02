---
title: "重要指令整理"
description: "colcon build、node 與 topic 改名、查詢 service 格式"
---

## 測試階段可以不需要一直rebuild

```bash
colcon build --packages-select my_py_pkg --symlink-install
```

- 使用 `colcon` 工具來建置指定的 ROS 2 套件 `my_py_pkg`，並包含了一些額外的選項：
    1. **`--packages-select my_py_pkg`**：
    - 這個選項指定只建置名為 `my_py_pkg` 的套件，而不是整個工作區的所有套件。這對於工作區中包含多個套件時非常有用，可以節省建置時間。
    1. **`--symlink-install`**：
    - 這個選項會在安裝目錄中創建符號連結，而不是複製檔案。這樣做的好處是當您修改套件中的源代碼時，不需要重新建置即可生效，適合在開發階段進行快速迭代。

---

## `rqt` and `rqt_graph`

---

## node 改名

```bash
# terminal 1
ros2 run my_py_pkg run_my_node --ros-args --remap __node:=custom_py

# terminal 2
ros2 run my_cpp_pkg cpp_node --ros-args --remap __node:=custom_cpp

# terminal 3
ros2 run turtlesim turtlesim_node --ros-args --remap __node:=donatello

# terminal 4
ros2 run turtlesim turtle_teleop_key --ros-args --remap  __node:=teleop_turtle
```

---

## topic rename

```bash
ros2 run my_py_pkg robot_news_station --ros-args -r __node:=my_station -r robot_news:=my_news
```

- `ros2 run my_py_pkg robot_news_station`: 運行 `my_py_pkg` 套件中的 `robot_news_station` 節點。
- `--ros-args`: 表示接下來的參數是 ROS 2 特定的參數。
- `-r __node:=my_station`: 將節點名稱設置為 `my_station`。
- `-r robot_news:=my_news`: 將 Topic 名稱 `robot_news` 重命名為 `my_news`。

---

## 找特定服務的格式

- 以turtlesim/Spawn為例
    - **啟動 node**
        
        ```bash
        ros2 run turtlesim turtlesim_node
        ```
        
    - **列出服務**：首先可以列出目前所有可用的服務，確認 `/spawn` 服務是否正在運行。
        
        ```bash
        ros2 service list
        ```
        
        在列出的服務中，應該能看到 `/spawn` 服務（如果 `turtlesim_node` 正在運行的話）。
        
    - **查看服務的型別**：確認 `/spawn` 服務的型別，以便了解該服務的訊息結構。
        
        ```bash
        ros2 service type /spawn
        ```
        
        執行後應該會顯示服務型別，例如 `turtlesim/srv/Spawn`。
        
    - **查看服務的詳細格式**：一旦知道了服務型別（例如 `turtlesim/srv/Spawn`），可以使用以下指令來查看其請求和回應的訊息格式：
        
        ```bash
        ros2 interface show turtlesim/srv/Spawn
        ```
        
        ![終端機顯示 turtlesim/srv/Spawn 的 request 與 response 欄位](../../../assets/basics/commands/spawn-interface.png)
