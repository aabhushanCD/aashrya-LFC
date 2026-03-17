import axiosInstance from "../../utils/axiosInstance";

export const viewVacancy = async () => {
  return await axiosInstance.get("/vacancy/vacancies");
};

export const postVaccancy = async (data) => {
  return await axiosInstance.post("/vacancy/vacancies", data);
};

// ---------------------AgreeMent------------------------

export const postApply = async (data) => {
  return await axiosInstance.post("/application/apply/", data);
};

export const myApplications = async () => {
  return await axiosInstance.get("/application/my-applications/");
};
