export const locationTree = [
  {
    division: "Dhaka",
    districts: [
      {
        district: "Dhaka",
        upazilas: [
          {
            upazila: "Dhanmondi",
            areas: ["Road 5", "Road 7", "Jigatola"],
          },
          {
            upazila: "Mirpur",
            areas: ["Mirpur 1", "Mirpur 10", "Pallabi"],
          },
          {
            upazila: "Uttara",
            areas: ["Sector 3", "Sector 7", "Sector 11"],
          },
        ],
      },
      {
        district: "Gazipur",
        upazilas: [
          {
            upazila: "Sreepur",
            areas: ["Sreepur Bazar", "Mawna", "Rajabari"],
          },
          {
            upazila: "Kaliakair",
            areas: ["Chandra", "Safipur", "Mouchak"],
          },
        ],
      },
    ],
  },
  {
    division: "Chattogram",
    districts: [
      {
        district: "Chattogram",
        upazilas: [
          {
            upazila: "Pahartali",
            areas: ["Nasirabad", "Oxygen", "A. K. Khan"],
          },
          {
            upazila: "Panchlaish",
            areas: ["Muradpur", "GEC", "2 No. Gate"],
          },
        ],
      },
      {
        district: "Cox's Bazar",
        upazilas: [
          {
            upazila: "Cox's Bazar Sadar",
            areas: ["Kolatoli", "Sugandha", "Bazar Ghata"],
          },
          {
            upazila: "Teknaf",
            areas: ["Hnila", "Shaplapur", "Sabrang"],
          },
        ],
      },
    ],
  },
  {
    division: "Rajshahi",
    districts: [
      {
        district: "Rajshahi",
        upazilas: [
          {
            upazila: "Boalia",
            areas: ["Shaheb Bazar", "Laxmipur", "C&B Mor"],
          },
          {
            upazila: "Motihar",
            areas: ["Kazla", "Binodpur", "Talaimari"],
          },
        ],
      },
      {
        district: "Natore",
        upazilas: [
          {
            upazila: "Natore Sadar",
            areas: ["Kanaikhali", "Borogacha", "Madrasa Mor"],
          },
          {
            upazila: "Bagatipara",
            areas: ["Malanchi", "Dayarampur", "Bagatipara Bazar"],
          },
        ],
      },
    ],
  },
];

export function getDivisions() {
  return locationTree.map((item) => item.division);
}

export function getDistrictsByDivision(division) {
  const selected = locationTree.find((item) => item.division === division);
  return selected ? selected.districts.map((item) => item.district) : [];
}

export function getUpazilasByDistrict(division, district) {
  const selectedDivision = locationTree.find((item) => item.division === division);
  if (!selectedDivision) return [];
  const selectedDistrict = selectedDivision.districts.find((item) => item.district === district);
  return selectedDistrict ? selectedDistrict.upazilas.map((item) => item.upazila) : [];
}

export function getAreasByUpazila(division, district, upazila) {
  const selectedDivision = locationTree.find((item) => item.division === division);
  if (!selectedDivision) return [];

  const selectedDistrict = selectedDivision.districts.find((item) => item.district === district);
  if (!selectedDistrict) return [];

  const selectedUpazila = selectedDistrict.upazilas.find((item) => item.upazila === upazila);
  return selectedUpazila ? selectedUpazila.areas : [];
}
