import React from "react";
import Field from "./Field";

const Form = ({ fields }) => {
  return (
    <form>
      {fields.map((field) => (
        <Field key={field.name} {...field} />
      ))}
    </form>
  );
};

export default Form;
