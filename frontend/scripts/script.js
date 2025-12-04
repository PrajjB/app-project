const API_BASE = "http://127.0.0.1:5000";

const foodSelect = document.getElementById("food-select");
const quantityInput = document.getElementById("quantity-input");
const addBtn = document.getElementById("add-btn");
const mealsList = document.getElementById("meals-list");
const calculateBtn = document.getElementById("calculate-btn");
const resultsCard = document.getElementById("results-card");
const totalsDiv = document.getElementById("totals");
const deficienciesDiv = document.getElementById("deficiencies");
const coverageDiv = document.getElementById("coverage");
const recommendationsDiv = document.getElementById("recommendations");


let meals = [];

async function loadFoods() {
  try {
    const res = await fetch(`${API_BASE}/foods`);
    const data = await res.json();
    const foods = data.foods || [];

    foodSelect.innerHTML = "";
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a food";
    foodSelect.appendChild(defaultOption);

    foods.forEach(food => {
      const opt = document.createElement("option");
      opt.value = food;
      opt.textContent = food;
      foodSelect.appendChild(opt);
    });
  } catch (err) {
    console.error("Error loading foods", err);
    foodSelect.innerHTML = "<option>Error loading foods</option>";
  }
}

addBtn.addEventListener("click", () => {
  const food = foodSelect.value;
  const quantity = parseFloat(quantityInput.value);

  if (!food) {
    alert("Please select a food.");
    return;
  }
  if (isNaN(quantity) || quantity <= 0) {
    alert("Please enter a valid quantity.");
    return;
  }

  meals.push({ food, quantity });
  renderMeals();
});

function renderMeals() {
  mealsList.innerHTML = "";
  meals.forEach((meal, index) => {
    const li = document.createElement("li");
    li.textContent = `${meal.food} × ${meal.quantity} servings`;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      meals.splice(index, 1);
      renderMeals();
    });

    li.appendChild(removeBtn);
    mealsList.appendChild(li);
  });
}

calculateBtn.addEventListener("click", async () => {
  if (meals.length === 0) {
    alert("Add at least one food item first.");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meals })
    });

    const data = await res.json();
    showResults(data);
  } catch (err) {
    console.error("Error calculating", err);
    alert("Error contacting backend. Is Flask running?");
  }
});

function showResults(data) {
  const totals = data.totals;
  const rda = data.rda;
  const deficiencies = data.deficiencies || [];
  const coverage = data.coverage || {};
  const severity = data.severity || {};
  const recommendations = data.recommendations || {};

  totalsDiv.innerHTML = "";
  deficienciesDiv.innerHTML = "";
  coverageDiv.innerHTML = "";
  recommendationsDiv.innerHTML = "";

  const nutrients = ["calories", "protein", "iron", "vit_c", "calcium"];
  const names = {
    calories: "Calories",
    protein: "Protein (g)",
    iron: "Iron (mg)",
    vit_c: "Vitamin C (mg)",
    calcium: "Calcium (mg)"
  };

  // ➤ TOTALS display
  nutrients.forEach(key => {
    const value = totals[key].toFixed(1);
    const required = rda[key];
    const div = document.createElement("div");
    div.textContent = `${names[key]}: ${value} / ${required}`;
    totalsDiv.appendChild(div);
  });

  // ➤ DEFICIENCIES display
  if (deficiencies.length === 0) {
    const span = document.createElement("span");
    span.className = "badge badge-good";
    span.textContent = "No deficiencies detected. Great job!";
    deficienciesDiv.appendChild(span);
  } else {
    deficiencies.forEach(item => {
      const span = document.createElement("span");
      span.className = "badge badge-bad";
      span.textContent = item;
      deficienciesDiv.appendChild(span);
    });
  }

  // ➤ COVERAGE & SEVERITY
  for (const key in coverage) {
    const pct = coverage[key];
    const sev = severity[key];

    const div = document.createElement("div");
    div.innerHTML = `<strong>${names[key]}:</strong> ${pct}% - ${sev}`;
    coverageDiv.appendChild(div);
  }

  // ➤ FOOD RECOMMENDATIONS
  for (const nutrient in recommendations) {
    const foods = recommendations[nutrient].join(", ");
    const div = document.createElement("div");
    div.innerHTML = `<strong>${nutrient}:</strong> ${foods}`;
    recommendationsDiv.appendChild(div);
  }

  resultsCard.classList.remove("hidden");
  resultsCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

loadFoods();