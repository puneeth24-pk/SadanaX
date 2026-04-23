import os
from typing import Tuple, List
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document
from dotenv import load_dotenv

load_dotenv()

class RAGService:
    def __init__(self):
        self.embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
        self.text_splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=150)

    def _store_path(self, user_id: str) -> str:
        return f"vector_stores/{user_id}"

    def create_vector_store(self, text: str, user_id: str) -> int:
        docs = [Document(page_content=text, metadata={"user_id": user_id})]
        split_docs = self.text_splitter.split_documents(docs)
        path = self._store_path(user_id)
        os.makedirs(path, exist_ok=True)
        vector_store = FAISS.from_documents(split_docs, self.embeddings)
        vector_store.save_local(path)
        return len(split_docs)

    def get_vector_store(self, user_id: str):
        path = self._store_path(user_id)
        if os.path.exists(os.path.join(path, "index.faiss")):
            try:
                return FAISS.load_local(path, self.embeddings, allow_dangerous_deserialization=True)
            except Exception as e:
                print(f"DEBUG: FAISS load failed: {e}")
                return None
        return None

    def retrieve_context(self, user_id: str, query: str, k: int = 3) -> str:
        context, _ = self.retrieve_context_with_chunks(user_id, query, k)
        return context

    def retrieve_context_with_chunks(self, user_id: str, query: str, k: int = 3) -> Tuple[str, List[dict]]:
        vector_store = self.get_vector_store(user_id)
        if not vector_store:
            return "", []
        results_with_scores = vector_store.similarity_search_with_score(query, k=k)
        
        chunks = []
        for doc, score in results_with_scores:
            chunks.append({
                "content": doc.page_content,
                "score": float(score),
                "metadata": doc.metadata
            })
            
        context = "\n\n".join([c["content"] for c in chunks])
        return context, chunks

    def add_to_vector_store(self, text: str, user_id: str, metadata: dict = None):
        if not metadata:
            metadata = {}
        metadata["user_id"] = user_id
        doc = Document(page_content=text, metadata=metadata)
        split_docs = self.text_splitter.split_documents([doc])
        
        vector_store = self.get_vector_store(user_id)
        path = self._store_path(user_id)
        if vector_store:
            vector_store.add_documents(split_docs)
            vector_store.save_local(path)
        else:
            vector_store = FAISS.from_documents(split_docs, self.embeddings)
            vector_store.save_local(path)
        return len(split_docs)

rag_service = RAGService()
