import PyPDF2
from docx import Document

# PDF function
def extract_pdf(path):
    text = ""
    with open(path, "rb") as file:
        reader = PyPDF2.PdfReader(file)
        for p in reader.pages:
            if p.extract_text():
                text += p.extract_text() + "\n"
    return text


# Word function
def extract_word(path):
    doc = Document(path)
    text = ""
    for para in doc.paragraphs:
        text += para.text + "\n"
    return text


# Input
path = input("Enter file name: ")

# Check file type
if path.endswith(".pdf"):
    content = extract_pdf(path)

elif path.endswith(".docx"):
    content = extract_word(path)

else:
    print("Unsupported file")
    exit()


# Save output
with open("output.txt", "w", encoding="utf-8") as file:
    file.write(content)

print("Content extracted successfully!")