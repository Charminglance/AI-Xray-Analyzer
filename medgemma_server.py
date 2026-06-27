from flask import Flask, request, jsonify
from transformers import pipeline, AutoProcessor, AutoModelForImageTextToText
from PIL import Image
import torch
import io

app = Flask(__name__)

print("Loading MedGemma... this will take a few minutes on first run (downloading ~9GB)")

model_id = "google/medgemma-4b-it"

processor = AutoProcessor.from_pretrained(model_id)
model = AutoModelForImageTextToText.from_pretrained(
    model_id,
    torch_dtype=torch.bfloat16,
    device_map="cuda"
)

print("MedGemma loaded and ready!")

@app.route('/analyze', methods=['POST'])
def analyze():
    try:
        image_file = request.files['xray']
        image = Image.open(io.BytesIO(image_file.read())).convert('RGB')

        messages = [
            {
                "role": "system",
                "content": [{"type": "text", "text": "You are an expert radiologist AI."}]
            },
            {
                "role": "user",
                "content": [
                    {"type": "image", "image": image},
                    {"type": "text", "text": """Analyze this X-ray and produce a structured radiology report:

1. Body Region: What part of the body is shown?
2. Image Quality: Is it suitable for diagnosis?
3. Findings: Describe everything you observe in detail.
4. Possible Diagnoses: List all conditions this may indicate.
5. Severity: Normal / Mild / Moderate / Severe / Critical
6. Recommendation: What should the patient do next?

If this is not an X-ray, say so clearly."""}
                ]
            }
        ]

        inputs = processor.apply_chat_template(
            messages,
            add_generation_prompt=True,
            tokenize=True,
            return_dict=True,
            return_tensors="pt"
        ).to(model.device)

        with torch.inference_mode():
            outputs = model.generate(**inputs, max_new_tokens=1024)

        input_len = inputs["input_ids"].shape[-1]
        result = processor.decode(outputs[0][input_len:], skip_special_tokens=True)

        return jsonify({"success": True, "result": result})

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5000)