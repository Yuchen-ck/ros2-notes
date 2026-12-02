---
title: "Lifecycle"
description: "Lifecycle node 的狀態與好處"
---

- Lifecycle Graph
    
    ```mermaid
    stateDiagram-v2
        [*] --> unconfigured
        unconfigured --> inactive: on_configure
        inactive --> unconfigured: on_cleanup
        inactive --> active: on_activate
        active --> inactive: on_deactivate
        unconfigured --> finalized: on_shutdown
        inactive --> finalized: on_shutdown
        active --> finalized: on_shutdown
        finalized --> [*]
    ```
    
    1. **啟動階段**：`on_configure()` → 進入 `Inactive` 狀態，相機已準備好但未啟動影像流。
    2. **運行階段**：`on_activate()` → 開始捕捉影像並處理。
    3. **暫停階段**：`on_deactivate()` → 暫停捕捉影像但保留相機初始化資源。
    4. **清理階段**：`on_cleanup()` → 徹底釋放相機資源。
    5. **關閉階段**：`on_shutdown()` → 結束相機操作，釋放所有系統資源。

---

### Benefit

- Hardware communication
- You want to initialize things in a specific order
- Easier reconfiguration
- Allocate resources and memory first
- Synchronize the initialization between several nodes

---

## Homework

1. 把 `move_robot_server` 改成 lifecycle node，並在 `on_activate`、`on_deactivate` 裡加入啟用與停用的機制。
2. 用參數設定 action name，同時啟動多個 server node，並寫一個 launch file。
3. 寫一個 lifecycle node manager，先讓所有 node 進入 configure，再一起 activate。

[Lifecycle：Python 版本](../../advanced/lifecycle-python/)

[Lifecycle：C++ 版本](../../advanced/lifecycle-cpp/)
