import axiosInstance from "../../utils/axiosInstance";

export const viewVacancy = async () => {
  return await axiosInstance.get("/vacancy/vacancies");
};

export const postVaccancy = async (data) => {
  return await axiosInstance.post("/vacancy/vacancies", data);
};
