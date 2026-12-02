---
title: 學習歷程
description: 依筆記與截圖上的日期整理的 ROS 2 學習時間軸
---

以前學過 ROS 1，2024 年 11 月開始改學 ROS 2。下面的日期都來自筆記內文或截圖上的時間。

## 2024 年 11 月：基礎與通訊

- **11/01** 決定先用 Ubuntu 22.04 與 Humble。→ [環境設定與基本概念](../basics/getting-started/)
- **11/06** `colcon build` 成功，`ros2 run` 卻失敗，最後發現是 `package.xml` 有問題。→ [Python 節點寫法](../basics/python-node/)
- **11/11** 完成 C++ 的 `SetBool` service，同一天開始學自定義 interface。→ [Services](../communication/services/)、[Interfaces](../communication/interfaces/)

## 2024 年 11 月下旬：機器人建模

- **11/19** 執行 `urdf_tutorial`。→ [URDF 簡介](../modeling/urdf-intro/)
- **11/22** 用 URDF 畫一台完整的車。心得是「把圖繪出來就懂了」。→ [URDF 文件撰寫](../modeling/urdf-writing/)
- **11/26** 設定 robot description package 的 `CMakeLists.txt`。→ [用 Launch file 廣播 URDF](../modeling/broadcast-urdf/)
- **11/28** 整天都在打慣性矩的公式。→ [Gazebo](../simulation/gazebo/)

## 2024 年 12 月：模擬與 Action

- **12/02** 寫 Gazebo 的 launch file 作業，花了很久。→ [Gazebo](../simulation/gazebo/)
- **12/04** 車體與手臂接在同一棵 TF Tree 上。→ [Gazebo](../simulation/gazebo/)
- **12/09** 還不會在 feedback callback 裡取消 goal，先記下來。→ [Actions](../actions/overview/)

## 2025 年 1 月：期末專案

- **01/06** 第一次寫 service client，呼叫 Turtlesim 的內建功能。→ [Step 1](../projects/step-1/)
- **01/07** 自定義 Action interface 之前都沒成功，這天重試。搞了一整天，烏龜終於動起來。→ [Step 2](../projects/step-2/)
- **01/17** 把 Lifecycle node 打包成 Component 並成功載入。→ [Lifecycle and Component](../advanced/lifecycle-component/)
