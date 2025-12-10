import os

from pydantic import BaseModel, Field
from generator import Generator

class Query(BaseModel):
    query : str = Field(description="Cypher query")

class QueryAI(BaseModel):
    prompt : str = Field(description="AI natural language query")


class Requester():
    def __init__(self, generator : Generator, labels) -> None:
        self.labels = labels
        self.generator = generator

    def generate_from_language(self, text:str):
        rel_schema = """
      {
        "id": "...",
        "source": "...",
        "target": "...",
        "type": "BROADCASTED_BY",
        "properties": {
          "date": "YYYY-MM-DD",
          "source_files": [
            "..."
          ],
          "reasoning": "string data"
        }
      },"""
        
        
        prompt=f"""
    You are an expert Neo4j developer and data scientist. Your task is to translate natural language questions into valid, optimized Cypher queries based strictly on the schema provided below.

    ### 1. GRAPH SCHEMA
    You must only use the following Nodes and Properties. Do not hallucinate attributes that are not listed here.

    **Available Node Labels & Properties:**
    {self.labels}
    IMPORTANT nodes dont have properties and all the data stored mostly in relationships.
    ---
    **Available Relationship attributes (example):**
    {rel_schema}
    ---
    ### 2. RULES & CONSTRAINTS
    - **all entity names are in lowercase in this database**
    - **Direction:** Pay close attention to relationship direction (e.g., `(a)-[:REL]->(b)` vs `(a)<-[:REL]-(b)`). If direction is ambiguous, use undirected relationships `(a)-[:REL]-(b)`.
    - **Case Sensitivity:** Assume string matching should be case-insensitive (e.g., use `toLower(n.name) = toLower('Value')` or `CONTAINS`) unless specified otherwise.
    - **Syntactical Correctness:** Ensure all queries are syntactically correct for the latest version of Neo4j.
    - **Output:** Do not provide explanations or conversational filler. Output ONLY the Cypher query inside a markdown code block.
    - **Use `CONTAINS` for string searches instead of exact matches.**
    - **Always set limot for data retrieved. If user doesnt asks specificly try to make it not greater that 500 entries**
    ---
    ### 4. CURRENT REQUEST
    **Natural Language Query:**
    {text}
    """
        
        query = self.generator.generate_one_shot(
            pydantic_model=Query,
            prompt=prompt
        )
        
        return query