from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import os

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_PATH = os.path.join(BASE_DIR, "data", "foods.csv")

df = pd.read_csv(CSV_PATH)

RDA = {
    "calories": 2000,
    "protein": 55,
    "iron": 18,
    "vit_c": 90,
    "calcium": 1000
}

DISPLAY_NAMES = {
    "calories": "Calories",
    "protein": "Protein",
    "iron": "Iron",
    "vit_c": "Vitamin C",
    "calcium": "Calcium"
}

@app.route("/foods", methods=["GET"])
def get_foods():
    foods = df["food"].tolist()
    return jsonify({"foods": foods})

@app.route("/calculate", methods=["POST"])
def calculate():
    data = request.get_json()
    meals = data.get("meals", [])

    # Compute totals via vector operations
    totals = {key: 0.0 for key in RDA}

    for meal in meals:
        food_name = meal.get("food")
        qty = float(meal.get("quantity", 1))

        row = df[df["food"] == food_name]
        if row.empty:
            continue

        row = row.iloc[0]
        for key in totals:
            totals[key] += row[key] * qty

    # Nutrient % coverage and severity classification
    coverage = {}
    severity = {}
    deficiencies = []

    for key, value in totals.items():
        pct = (value / RDA[key]) * 100 if RDA[key] > 0 else 0
        coverage[key] = round(pct, 1)

        if pct < 50:
            severity[key] = "Severe Deficiency"
            deficiencies.append(DISPLAY_NAMES[key])
        elif pct < 80:
            severity[key] = "Mild Deficiency"
            deficiencies.append(DISPLAY_NAMES[key])
        elif pct <= 120:
            severity[key] = "Meets Requirement"
        else:
            severity[key] = "Excess Intake"

    # Nutrient-based food recommendations
    recommendations = {}
    for key in deficiencies:
        col = [k for k, v in DISPLAY_NAMES.items() if v == key][0]  # reverse map
        top_foods = (
            df.sort_values(by=col, ascending=False)
              .head(3)["food"]
              .tolist()
        )
        recommendations[key] = top_foods

    response = {
        "totals": totals,
        "coverage": coverage,
        "severity": severity,
        "recommendations": recommendations,
        "deficiencies": deficiencies,
        "rda": RDA
    }

    return jsonify(response)

if __name__ == "__main__":
    print("Starting Flask server...")
    app.run(debug=True, host="127.0.0.1", port=5000)