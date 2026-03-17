import { useQuery } from "@tanstack/react-query";
import { myApplications, viewVacancy } from "./caretaker.service";

export const useVacancy = () => {
  return useQuery({
    queryKey: ["vacancies"],
    queryFn: viewVacancy,
  });
};

export const useVacancyApplications = () => {
  return useQuery({
    queryKey: ["my-application"],
    queryFn: myApplications,
  });
};
