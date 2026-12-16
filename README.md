# Gender Vision AI

Male vs Female face classification with **MobileNetV2** transfer learning, plus a **Vercel-ready web GUI** that runs inference in the browser via ONNX.

## Project layout

| Path | Purpose |
|------|---------|
| `Gender_Face_Classification.ipynb` | Training notebook (local / Colab) |
| `scripts/export_tfjs.py` | Train + export Keras / SavedModel |
| `web/` | Next.js GUI (deploy this to Vercel) |
| `web/public/model/gender.onnx` | Browser inference model (~9 MB) |

## Local GUI

```powershell
cd "D:\Waqar Project\web"
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — upload a face photo to classify.

## Deploy on Vercel

1. Push this repo to GitHub (or import the `web` folder).
2. In Vercel → **Add New Project** → import the repo.
3. Set **Root Directory** to `web`.
4. Framework: Next.js (auto-detected). Build: `npm run build`.
5. Deploy.

The ONNX model is served as a static file from `/model/gender.onnx`. Inference uses `onnxruntime-web` (WASM) entirely in the browser — no GPU server required.

### CLI deploy (optional)

```powershell
cd "D:\Waqar Project\web"
npx vercel --yes
```

## Retrain / refresh the web model

```powershell
cd "D:\Waqar Project"
.\.venv\Scripts\Activate.ps1
python scripts\export_tfjs.py
python -c "import os; os.environ['TF_CPP_MIN_LOG_LEVEL']='2'; from pathlib import Path; import tensorflow as tf; import tf2onnx; m=tf.keras.models.load_model('gender_classifier.keras'); spec=(tf.TensorSpec((1,160,160,3), tf.float32, name='image'),); tf2onnx.convert.from_keras(m, input_signature=spec, opset=13, output_path='web/public/model/gender.onnx'); print('ok')"
```

## Notebook / training setup

```powershell
.\setup.ps1
.\.venv\Scripts\Activate.ps1
jupyter notebook Gender_Face_Classification.ipynb
```

Smoke test:

```powershell
.\.venv\Scripts\python.exe smoke_test.py
```
