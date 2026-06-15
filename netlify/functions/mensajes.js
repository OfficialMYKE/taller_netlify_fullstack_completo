const { createClient } = require("@supabase/supabase-js");

function respuesta(statusCode, data) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  };
}

function validarEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getSupabase() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Faltan las variables de entorno SUPABASE_URL o SUPABASE_ANON_KEY");
  }

  return createClient(supabaseUrl, supabaseKey);
}

exports.handler = async function(event, context) {
  try {
    const supabase = getSupabase();

    if (event.httpMethod === "GET") {
      const { data, error } = await supabase
        .from("mensajes")
        .select("*")
        .order("fecha", { ascending: false });

      if (error) {
        return respuesta(500, { ok: false, error: error.message });
      }

      return respuesta(200, {
        ok: true,
        data: data || []
      });
    }

    if (event.httpMethod === "POST") {
      const body = JSON.parse(event.body || "{}");
      const { nombre, email, mensaje } = body;

      if (!nombre || !email || !mensaje) {
        return respuesta(400, {
          ok: false,
          error: "Nombre, email y mensaje son obligatorios."
        });
      }

      if (!validarEmail(email)) {
        return respuesta(400, {
          ok: false,
          error: "El email no tiene un formato válido."
        });
      }

      if (mensaje.length < 10) {
        return respuesta(400, {
          ok: false,
          error: "El mensaje debe tener al menos 10 caracteres."
        });
      }

      const { data, error } = await supabase
        .from("mensajes")
        .insert([{ nombre, email, mensaje }])
        .select()
        .single();

      if (error) {
        return respuesta(500, { ok: false, error: error.message });
      }

      return respuesta(201, {
        ok: true,
        message: "Mensaje recibido correctamente.",
        data
      });
    }

    return respuesta(405, {
      ok: false,
      error: "Método no permitido. Usa GET o POST."
    });
  } catch (error) {
    console.error(error);
    return respuesta(500, {
      ok: false,
      error: "Error interno en la función."
    });
  }
};
