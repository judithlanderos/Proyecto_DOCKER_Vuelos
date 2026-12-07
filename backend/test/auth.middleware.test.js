const { verificarSesion } = require("../middlewares/auth");

const crearRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("middleware verificarSesion", () => {
  test("responde 401 cuando no existe la sesion", () => {
    const req = {};
    const res = crearRes();
    const next = jest.fn();

    verificarSesion(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: expect.stringContaining("No autorizado"),
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("responde 401 cuando la sesion no tiene usuario", () => {
    const req = { session: {} };
    const res = crearRes();
    const next = jest.fn();

    verificarSesion(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("continua con next() cuando hay un usuario en sesion", () => {
    const req = { session: { usuario: { id: 1 } } };
    const res = crearRes();
    const next = jest.fn();

    verificarSesion(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
});