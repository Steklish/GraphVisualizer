import os

from pydantic import BaseModel, Field
from generator import Generator

from google_gen import GoogleGenAI
from dotenv import load_dotenv

load_dotenv(override=True)


class Query(BaseModel):
    query : str = Field(description="Cypher query")



generator = Generator(client=GoogleGenAI(os.getenv("GEMINI_API_KEY")))

def generate_from_language(text:str):
    labels = None
    rel_schema = None
    prompt=(f"""
    Here is a comprehensive prompt template designed to get high-quality Cypher queries. I have structured it to ensure the LLM understands the **Graph Schema** (Nodes, Relationships, and Properties) before attempting to write the query.

You can copy and paste this directly. I have clearly marked the section where you should input your specific schema details.

***

### The Prompt

```text
You are an expert Neo4j developer and data scientist. Your task is to translate natural language questions into valid, optimized Cypher queries based strictly on the schema provided below.

### 1. GRAPH SCHEMA
You must only use the following Nodes and Properties. Do not hallucinate attributes that are not listed here.

**Available Node Labels & Properties:**
{labels}
*Example format:*
- (:Person) has properties: name, born_year, id
- (:Movie) has properties: title, release_year, tagline

**Available Relationship Types:**
{rel_schema}
*Example format:*
- (:Person)-[:ACTED_IN]->(:Movie)
- (:Person)-[:DIRECTED]->(:Movie)
"""
"""
- (:User)-[:RATED {rating: Float}]->(:Movie)
"""
"""
### 2. RULES & CONSTRAINTS
- **Direction:** Pay close attention to relationship direction (e.g., `(a)-[:REL]->(b)` vs `(a)<-[:REL]-(b)`). If direction is ambiguous, use undirected relationships `(a)-[:REL]-(b)`.
- **Case Sensitivity:** Assume string matching should be case-insensitive (e.g., use `toLower(n.name) = toLower('Value')` or `CONTAINS`) unless specified otherwise.
- **Syntactical Correctness:** Ensure all queries are syntactically correct for the latest version of Neo4j.
- **Output:** Do not provide explanations or conversational filler. Output ONLY the Cypher query inside a markdown code block.

### 3. EXAMPLES (Few-Shot Learning)
**Input:** "Find all movies released after 2000."
**Output:**
```cypher
MATCH (m:Movie)
WHERE m.release_year > 2000
RETURN m.title, m.release_year
```

**Input:** "Who directed the movie 'Matrix'?"
**Output:**
```cypher
MATCH (p:Person)-[:DIRECTED]->(m:Movie)
WHERE toLower(m.title) = 'matrix'
RETURN p.name
```

### 4. CURRENT REQUEST
**Natural Language Query:**
{text}
```

***

### How to fill out the "Schema" section efficiently
To get the best results, you need to be specific about which nodes connect to which.

**Option A: Simple List (Good for simple graphs)**
> **Available Node Labels:**
> `(:Customer)`, `(:Product)`, `(:Order)`
>
> **Available Relationships:**
> `(:Customer)-[:PLACED]->(:Order)`
> `(:Order)-[:CONTAINS]->(:Product)`

**Option B: The "APOC" Meta-graph (Best for automation)**
If you are doing this programmatically, you can actually run a query on your Neo4j database to generate the schema for the prompt automatically. Run this Cypher query in your database:

```cypher
CALL apoc.meta.schema() YIELD value
RETURN value
```
*Copy the JSON result and paste it into the "Graph Schema" section of the prompt.*

### Tips for Better Results
1.  **Properties Matter:** If the user asks "Find users over 21," the LLM needs to know if the property is `age` (integer) or `birthdate` (datetime). Make sure properties are listed in section 1.
2.  **Date/Time Handling:** If your graph uses specific formatting for dates (e.g., Epoch strings vs Neo4j Date objects), mention that in the "Rules" section.
3.  **Ambiguity:** If you want the LLM to guess partial matches (fuzzy search), add a rule: *"Use `CONTAINS` for string searches instead of exact matches."*
    """)
    
    generator.generate_one_shot(
        pydantic_model=Query,
        prompt=""
    )