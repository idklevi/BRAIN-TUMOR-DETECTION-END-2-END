# Brain Tumor Detection: End to End

A deep learning web application that classifies brain tumor MRI scans as glioma, meningioma or pituitary, using a fine-tuned ResNet50. The project covers the full pipeline, from preprocessing the raw dataset to serving predictions from a Flask app.

> **Medical disclaimer:** This project is for educational and research purposes only. It is not a substitute for professional medical diagnosis. Always consult a qualified medical professional.

![Home page of the web app](docs/screenshots/home.png)

![Upload page with sample scans](docs/screenshots/upload.png)

## Contents

- [Overview](#overview)
- [Tech stack](#tech-stack)
- [Setup](#setup)
- [Usage](#usage)
- [Model](#model)
- [Dataset](#dataset)
- [Project structure](#project-structure)
- [Limitations](#limitations)
- [Future improvements](#future-improvements)
- [References](#references)
- [License](#license)

## Overview

The project applies transfer learning to MRI classification and includes:

- Processing the raw `.mat` MRI data and converting it to images
- Training and fine-tuning ResNet50 for three classes
- A responsive web interface for uploading a scan and viewing the prediction with per-class scores
- A Docker image that serves the app with Gunicorn

```
MRI image upload
      |
Preprocessing (resize to 224x224, tensor, ImageNet normalization)
      |
ResNet50 inference
      |
Predicted tumor type and softmax score for each class
```

## Tech stack

| Layer            | Technology             |
| ---------------- | ---------------------- |
| Language         | Python                 |
| Deep learning    | PyTorch, Torchvision   |
| Model            | ResNet50               |
| Backend          | Flask, Gunicorn        |
| Frontend         | HTML, CSS, JavaScript, Jinja2 |
| Image processing | Pillow                 |
| Deployment       | Docker, Render         |

## Setup

The Docker image uses Python 3.10. The first start needs an internet connection, because Torchvision downloads the ImageNet ResNet50 weights (about 98 MB) and caches them.

### Run locally

```bash
git clone https://github.com/idklevi/BRAIN-TUMOR-DETECTION-END-2-END.git
cd BRAIN-TUMOR-DETECTION-END-2-END

python -m venv venv
source venv/bin/activate        # Linux/macOS
venv\Scripts\activate           # Windows

pip install -r requirements.txt
python app.py
```

Open <http://127.0.0.1:5000>.

On macOS, AirPlay Receiver may already be using port 5000. In that case, run the app on another port with Gunicorn:

```bash
gunicorn -b 127.0.0.1:8000 app:app
```

### Run with Docker

```bash
docker build -t brain-tumor-detection .
docker run -p 10000:10000 brain-tumor-detection
```

Open <http://127.0.0.1:10000>.

## Usage

1. Open the app and select **Analyze a scan**.
2. Drop in an MRI image or browse for one. JPG, PNG and GIF files up to 16 MB are accepted.
3. Select **Analyze scan** to see the predicted tumor type and the score for each class.

The upload page includes four sample scans to try. More are available in `Brain-Tumor-Test-Images/`.

### Routes

| Method | Route   | Description                                                                 |
| ------ | ------- | --------------------------------------------------------------------------- |
| `GET`  | `/`     | Home page                                                                   |
| `GET`  | `/uimg` | Upload page                                                                 |
| `POST` | `/uimg` | Classifies the image in the multipart field `file` and returns an HTML result page |

`POST /uimg` returns `400` for a missing file or unsupported file extension.

```bash
curl -F "file=@Brain-Tumor-Test-Images/1.jpg" http://127.0.0.1:5000/uimg
```

## Model

The model is a ResNet50 pretrained on ImageNet, with its final fully connected layer replaced to output three classes.

```
Input (224x224x3)
      |
ResNet50 backbone
      |
Fully connected layer (2048 -> 3)
      |
Meningioma / Glioma / Pituitary
```

### Performance

| Metric        | Value |
| ------------- | :---: |
| Accuracy      | ~99%  |
| Glioma F1     | ~99%  |
| Meningioma F1 | ~98%  |
| Pituitary F1  | ~99%  |

These figures are specific to this dataset and may not generalize to real-world clinical data. Class imbalance slightly affects meningioma performance.

### Weights

The trained weights (about 90 MB) are included at `models/bt_resnet50_model.pt`. If the file is missing, the app downloads the weights from Google Drive with `gdown` at startup.

## Dataset

| Property     | Details                               |
| ------------ | ------------------------------------- |
| Name         | Brain Tumor Dataset                   |
| Author       | Jun Cheng                             |
| Source       | Figshare                              |
| Total images | 3,064                                 |
| Patients     | 233                                   |
| Format       | `.mat` (MATLAB), converted to `.jpg`  |
| Task         | Multi-class classification, 3 classes |

### Class distribution

| Class      | Description                               | Samples |
| ---------- | ----------------------------------------- | ------: |
| Glioma     | Aggressive tumor from glial cells         |   1,426 |
| Meningioma | Tumor from brain membranes (often benign) |     708 |
| Pituitary  | Tumor in the pituitary gland              |     930 |

### File structure

Each `.mat` file contains:

| Field                | Description                |
| -------------------- | -------------------------- |
| `cjdata.image`       | MRI image matrix           |
| `cjdata.label`       | Tumor label (1, 2, 3)      |
| `cjdata.tumorBorder` | Tumor boundary coordinates |
| `cjdata.tumorMask`   | Binary tumor mask          |

### Preprocessing

- Converted `.mat` files to `.jpg` and organized them into class folders
- Resized images to 224x224
- Normalized with the ImageNet mean and standard deviation

## Project structure

```
.
├── app.py                      # Flask app: model loading, inference, routes
├── models/                     # Trained weights
├── templates/                  # Jinja2 pages, sharing base.html
├── static/
│   ├── css/style.css
│   ├── js/stage.js             # Home page scan viewer
│   ├── js/upload.js            # File selection, loading and error states
│   └── img/                    # Icon and sample scans
├── Brain-Tumor-Test-Images/    # Sample scans
├── docs/screenshots/           # README images
├── Dockerfile
├── requirements.txt
└── LICENSE
```

## Limitations

- Small dataset with class imbalance
- No clinical validation; not suitable for medical diagnosis
- No "no tumor" class: every image is assigned to one of the three tumor types

## Future improvements

- Grad-CAM visualization
- A larger dataset
- Faster inference

## References

- Jun Cheng, Brain Tumor Dataset (Figshare)
- He et al., *Deep Residual Learning for Image Recognition*, 2015
- PyTorch transfer learning documentation
- Interface style inspired by [Vitara](https://dribbble.com/shots/27999578-Vitara-Smart-Healthcare-Dashboard-UI) by Alamin Hossen

## License

MIT. See [LICENSE](LICENSE).
