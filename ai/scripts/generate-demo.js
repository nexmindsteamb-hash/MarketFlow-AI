// Real Gemini demo. Usage (from the ai folder):
//   node scripts/generate-demo.js [platform] [tone] [itemIndex] [variations]
//   node scripts/generate-demo.js instagram friendly 0 2
const { generateContent } = require("../src/services/generateContent");
const data = require("../fixtures/mock-company-data.json");

async function main() {
  const [platform = "instagram", tone = "professional", index = "0", variations = "1"] = process.argv.slice(2);
  const companyItem = data.items[Number(index)];
  if (!companyItem) throw new Error(`No mock item at index ${index}`);
  const result = await generateContent({ companyItem, platform, tone, goal: "leads", variations: Number(variations) });
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error(`Failed: [${err.code || "ERROR"}] ${err.message}`);
  process.exit(1);
});
