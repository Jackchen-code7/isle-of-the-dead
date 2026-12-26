# isle-of-the-dead

《死之岛》第一版用 Three.js 重现阿诺德·勃克林画中的海岛。可以从原画视角观看，随舟靠近岛屿，俯瞰全岛，或环绕岛屿漫游。

![死之岛三维场景](assets/first.jpg)

## 离线体验

下载 [dist/index.html](dist/index.html)，用支持 WebGL 2 的浏览器打开。拖动旋转视角，滚轮或双指缩放。点击右上角的声波图标可开启海浪声。

## 从源码运行

安装 Node.js、npm 和 Python 3 后，在项目根目录执行以下命令。

```sh
npm ci
npm run build
npm start
```

打开 <http://localhost:3000>。根目录的 index.html 是构建模板，修改源码后重新构建即可更新 dist/index.html。

岩石材质来自 [Poly Haven · Rock Face 03](https://polyhaven.com/a/rock_face_03)（CC0）。
