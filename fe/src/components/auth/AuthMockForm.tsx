"use client";

import React, { useState } from "react";

type AuthMockFormProps = {
  mode: "login" | "register" | "forgot";
};

const titleMap = {
  login: "Đăng nhập mock",
  register: "Tạo tài khoản mock",
  forgot: "Khôi phục mật khẩu mock"
};

export function AuthMockForm({ mode }: AuthMockFormProps) {
  const [submitted, setSubmitted] = useState(false);

  return (
    <form
      className="form-panel form-grid"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <h1>{titleMap[mode]}</h1>
      {submitted ? <div className="success-note">Flow auth mock đã chạy. Token thật sẽ nằm trong httpOnly cookie.</div> : null}
      {mode === "register" ? (
        <div className="field">
          <label htmlFor="fullName">Họ tên</label>
          <input id="fullName" placeholder="Nguyễn Văn A" />
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" placeholder="user@example.com" />
      </div>
      {mode !== "forgot" ? (
        <div className="field">
          <label htmlFor="password">Mật khẩu</label>
          <input id="password" type="password" placeholder="P@ssw0rd123" />
        </div>
      ) : null}
      <button className="button" type="submit">
        {mode === "login" ? "Đăng nhập" : mode === "register" ? "Đăng ký" : "Gửi email khôi phục"}
      </button>
    </form>
  );
}
