const API_BASE = "http://localhost:5260/api";

const sampleData = [
  { fullName: "Nguyen Van An", dharmaName: "Thien Tam", phoneNumber: "0901234561", emergencyPhone: "0909999001", identityCard: "079200001001", gender: "Nam", birthYear: 1995, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Tran Thi Binh", dharmaName: "Dieu Phuoc", phoneNumber: "0901234562", emergencyPhone: "0909999002", identityCard: "079200001002", gender: "Nu", birthYear: 1998, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Le Van Cuong", dharmaName: "Minh Duc", phoneNumber: "0901234563", emergencyPhone: "0909999003", identityCard: "079200001003", gender: "Nam", birthYear: 2000, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Pham Thi Dung", dharmaName: "Dieu Hanh", phoneNumber: "0901234564", emergencyPhone: "0909999004", identityCard: "079200001004", gender: "Nu", birthYear: 1996, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Hoang Van Em", dharmaName: "Thien An", phoneNumber: "0901234565", emergencyPhone: "0909999005", identityCard: "079200001005", gender: "Nam", birthYear: 1999, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Vo Thi Phuong", dharmaName: "Dieu An", phoneNumber: "0901234566", emergencyPhone: "0909999006", identityCard: "079200001006", gender: "Nu", birthYear: 2001, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Dang Van Giang", dharmaName: "Minh Tri", phoneNumber: "0901234567", emergencyPhone: "0909999007", identityCard: "079200001007", gender: "Nam", birthYear: 1997, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Bui Thi Hoa", dharmaName: "Dieu Phuong", phoneNumber: "0901234568", emergencyPhone: "0909999008", identityCard: "079200001008", gender: "Nu", birthYear: 2002, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Dinh Van Inh", dharmaName: "Thien Giac", phoneNumber: "0901234569", emergencyPhone: "0909999009", identityCard: "079200001009", gender: "Nam", birthYear: 1994, pickupPoint: "Chùa Vân Đức" },
  { fullName: "Do Thi Khanh", dharmaName: "Dieu Tue", phoneNumber: "0901234570", emergencyPhone: "0909999010", identityCard: "079200001010", gender: "Nu", birthYear: 2003, pickupPoint: "Chùa Vân Đức" },
];

async function main() {
  console.log("Fetching retreats...");
  const res = await fetch(`${API_BASE}/retreats`);
  if (!res.ok) {
    console.error("Failed to fetch retreats", res.status);
    return;
  }
  const retreats = await res.json();
  console.log(`Found ${retreats.length} retreats.`);
  
  if (retreats.length === 0) {
    console.error("No retreats found.");
    return;
  }

  // Pick the first retreat or an active one
  const targetRetreat = retreats[0];
  console.log(`Registering 10 participants for retreat: "${targetRetreat.title}" (ID: ${targetRetreat.id})`);

  for (let i = 0; i < sampleData.length; i++) {
    const participant = sampleData[i];
    const pickup = targetRetreat.pickupPoints ? targetRetreat.pickupPoints.split("|")[0].trim() : participant.pickupPoint;
    const body = {
      ...participant,
      pickupPoint: pickup,
      borrowAoTrang: i % 2 === 0
    };

    console.log(`[${i+1}/10] Registering ${participant.fullName} (CCCD: ${participant.identityCard})...`);
    try {
      const regRes = await fetch(`${API_BASE}/retreatRegistrations/retreats/${targetRetreat.id}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (regRes.ok) {
        const data = await regRes.json();
        console.log(`   -> Success! STT: ${data.registrationNumber}`);
      } else {
        const errText = await regRes.text();
        console.log(`   -> Response (${regRes.status}): ${errText}`);
      }
    } catch (e) {
      console.error(`   -> Failed: ${e.message}`);
    }
  }

  console.log("\nDone registering 10 test participants.");
}

main();
