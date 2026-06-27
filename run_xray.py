import torch
from transformers import pipeline
from PIL import Image

print("Initializing MedGemma-4B... (This will download files if it's your first run)")

# 1. Set up the pipeline for Image-Text tasks
# We use bfloat16 to make it run faster and fit comfortably on your Legion 5 GPU
pipe = pipeline(
    "image-text-to-text", 
    model="google/medgemma-4b-it", 
    torch_dtype=torch.bfloat16, 
    device_map="auto"
)

# 2. Point to your sample X-ray image file
# Put an actual .jpg image inside your project folder and put its name here!
image_path = "sample_xray.jpg"  
image = Image.open(image_path)

# 3. Ask your medical prompt
prompt = "Analyze this chest X-ray. Identify if there are signs of pneumonia or pleural effusion, and describe the lung fields."

print("\nProcessing image with AI...")
output = pipe(images=image, text=prompt, max_new_tokens=256)

print("\n--- Diagnostic Analysis Result ---")
print(output[0]["generated_text"])