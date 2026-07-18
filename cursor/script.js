const form = document.querySelector("#bmi-form");
const heightInput = document.querySelector("#height");
const weightInput = document.querySelector("#weight");
const heightUnit = document.querySelector("#height-unit");
const weightUnit = document.querySelector("#weight-unit");
const errorMessage = document.querySelector("#error-message");
const result = document.querySelector("#result");
const bmiScore = document.querySelector("#bmi-score");
const bmiCategory = document.querySelector("#bmi-category");
const bmiMessage = document.querySelector("#bmi-message");
const unitButtons = document.querySelectorAll(".unit-button");

let selectedUnit = "metric";

const categories = [
  {
    max: 18.5,
    name: "Underweight",
    message: "Your BMI is below the typical healthy range.",
  },
  {
    max: 25,
    name: "Healthy range",
    message: "Your BMI falls within the typical healthy range.",
  },
  {
    max: 30,
    name: "Overweight",
    message: "Your BMI is above the typical healthy range.",
  },
  {
    max: Infinity,
    name: "Obese",
    message: "Your BMI is well above the typical healthy range.",
  },
];

function clearResult() {
  errorMessage.textContent = "";
  result.hidden = true;
}

function updateUnits(unit) {
  selectedUnit = unit;
  const isMetric = unit === "metric";

  heightUnit.textContent = isMetric ? "cm" : "in";
  weightUnit.textContent = isMetric ? "kg" : "lb";
  heightInput.placeholder = isMetric ? "175" : "69";
  weightInput.placeholder = isMetric ? "70" : "154";

  heightInput.value = "";
  weightInput.value = "";
  clearResult();

  unitButtons.forEach((button) => {
    const isActive = button.dataset.unit === unit;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

unitButtons.forEach((button) => {
  button.addEventListener("click", () => updateUnits(button.dataset.unit));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const height = Number.parseFloat(heightInput.value);
  const weight = Number.parseFloat(weightInput.value);

  if (!Number.isFinite(height) || !Number.isFinite(weight) || height <= 0 || weight <= 0) {
    clearResult();
    errorMessage.textContent = "Please enter a valid height and weight.";
    return;
  }

  const bmi =
    selectedUnit === "metric"
      ? weight / (height / 100) ** 2
      : (703 * weight) / height ** 2;

  const category = categories.find((item) => bmi < item.max);

  errorMessage.textContent = "";
  bmiScore.textContent = bmi.toFixed(1);
  bmiCategory.textContent = category.name;
  bmiMessage.textContent = category.message;
  result.hidden = false;
});

updateUnits("metric");
