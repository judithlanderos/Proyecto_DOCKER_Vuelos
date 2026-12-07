jest.mock("../models/index", () => ({
  Usuario: { findOne: jest.fn(), create: jest.fn() },
  Pasajero: { create: jest.fn() },
}));

const bcrypt = require("bcryptjs");
const { Usuario, Pasajero } = require("../models/index");
const {
  registro,
  login,
  logout,
  verificarSesion,
} = require("../controllers/authController");

const crearRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const datosRegistro = {
  nombre: "Ana",
  primer_apellido: "Lopez",
  segundo_apellido: "Perez",
  correo: "ana@correo.com",
  password: "Secreta123",
  telefono: "4491234567",
  nacionalidad: "Mexicana",
  num_pasaporte: "MX123456",
  genero: "femenino",
};

describe("authController", () => {
  const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

  beforeEach(() => {
    Usuario.findOne.mockReset();
    Usuario.create.mockReset();
    Pasajero.create.mockReset();
  });

  afterAll(() => errorSpy.mockRestore());

  describe("registro", () => {
    test("rechaza con 400 si el correo ya esta registrado", async () => {
      Usuario.findOne.mockResolvedValue({ id_usuario: 1 });
      const res = crearRes();

      await registro({ body: datosRegistro }, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(Usuario.create).not.toHaveBeenCalled();
    });

    test("crea el usuario con la contrasena cifrada y su pasajero", async () => {
      Usuario.findOne.mockResolvedValue(null);
      Usuario.create.mockResolvedValue({ id_usuario: 7 });
      Pasajero.create.mockResolvedValue({});
      const res = crearRes();

      await registro({ body: datosRegistro }, res);

      const datosUsuario = Usuario.create.mock.calls[0][0];
      expect(datosUsuario.password).not.toBe("Secreta123");
      expect(await bcrypt.compare("Secreta123", datosUsuario.password)).toBe(true);
      expect(Pasajero.create).toHaveBeenCalledWith(
        expect.objectContaining({ id_usuario: 7, correo: "ana@correo.com" }),
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });

    test("responde 500 si ocurre un error interno", async () => {
      Usuario.findOne.mockRejectedValue(new Error("fallo de BD"));
      const res = crearRes();

      await registro({ body: datosRegistro }, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe("login", () => {
    test("responde 401 si el usuario no existe", async () => {
      Usuario.findOne.mockResolvedValue(null);
      const res = crearRes();

      await login({ body: { correo: "x@x.com", password: "a" }, session: {} }, res);

      expect(res.status).toHaveBeenCalledWith(401);
    });

    test("responde 401 si la contrasena es incorrecta", async () => {
      const hash = await bcrypt.hash("OtraClave", 4);
      Usuario.findOne.mockResolvedValue({ id_usuario: 1, password: hash });
      const res = crearRes();

      await login(
        { body: { correo: "ana@correo.com", password: "Secreta123" }, session: {} },
        res,
      );

      expect(res.status).toHaveBeenCalledWith(401);
    });

    test("inicia sesion con credenciales correctas", async () => {
      const hash = await bcrypt.hash("Secreta123", 4);
      Usuario.findOne.mockResolvedValue({
        id_usuario: 1,
        nombre: "Ana",
        correo: "ana@correo.com",
        password: hash,
        rol: "usuario",
        genero: "femenino",
      });
      const req = {
        body: { correo: "ana@correo.com", password: "Secreta123" },
        session: {},
      };
      const res = crearRes();

      await login(req, res);

      expect(req.session.usuario).toEqual({
        id: 1,
        nombre: "Ana",
        correo: "ana@correo.com",
        rol: "usuario",
        genero: "femenino",
      });
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: "Login exitoso." }),
      );
      expect(res.status).not.toHaveBeenCalled();
    });
  });

  describe("logout", () => {
    test("destruye la sesion y responde correctamente", () => {
      const req = { session: { destroy: jest.fn((cb) => cb()) } };
      const res = crearRes();

      logout(req, res);

      expect(req.session.destroy).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ message: expect.any(String) });
      expect(res.status).not.toHaveBeenCalled();
    });

    test("responde 500 si no se puede destruir la sesion", () => {
      const req = { session: { destroy: jest.fn((cb) => cb(new Error("x"))) } };
      const res = crearRes();

      logout(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe("verificarSesion", () => {
    test("indica autenticado cuando hay usuario en sesion", () => {
      const res = crearRes();

      verificarSesion({ session: { usuario: { id: 1 } } }, res);

      expect(res.json).toHaveBeenCalledWith({
        autenticado: true,
        usuario: { id: 1 },
      });
    });

    test("indica no autenticado cuando no hay sesion", () => {
      const res = crearRes();

      verificarSesion({}, res);

      expect(res.json).toHaveBeenCalledWith({ autenticado: false });
    });
  });
});