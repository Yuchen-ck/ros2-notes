---
title: "URDF 簡介"
description: "URDF 是什麼、怎麼開啟，以及撰寫的難點"
---

## URDF (Unified Robot Description Format)文件
- Description of all the elements in a robot.
    - 定義機器人的靜態結構（例如：每個部件的大小、形狀、質量、相對位置）。
    - 為機器人模擬（如 Gazebo）提供必要的物理屬性。
- Used to generate TF Tree
    - 定義機器人的座標系，幫助建立 **TF Tree**。
- `XML` format

---

## 開啟 URDF
- easy sample
    - 指令
        
        ```bash
        ros2 launch urdf_tutorial display.launch.py model:=/opt/ros/humble/share/urdf_tutorial/urdf/08-macroed.urdf.xacro
        ```
        
        ![終端機執行 urdf_tutorial 的 display.launch.py](../../../assets/modeling/urdf-intro/urdf-tutorial-launch.png)

---

## URDF 撰寫的兩大難點
- **如何使用 URDF 將兩個部件（links）透過關節（joint）組裝起來**：
    - URDF 的主要目的是描述機器人各個部分之間的關係，而這些部分被稱為「連桿」（links）。
    - 連桿之間的連接使用「關節」（joints）來定義，例如旋轉關節（re-volute joint）或固定關節（fixed joint）。
    - 這一步通常包括定義連桿的父子關係和相對位姿（位置與方向）。
- **完成整個機器人模型的組裝流程**：
    - 建立 URDF 文件需要一步一步地進行，每一步描述一個連桿及其與其他連桿的關節關係。
    - 目的是確保機器人的模型結構正確且可用於模擬或可視化。

---
