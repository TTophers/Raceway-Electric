
export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed."
    });
  }

  try {
    const {
      first_name,
      last_name,
      phone,
      email,
      service,
      message
    } = req.body || {};

    // Validate required fields
    if (!first_name || !last_name || !phone || !email || !service) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields."
      });
    }

    // Validate email
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    // Make sure environment variables exist
    if (!process.env.RESEND_API_KEY || !process.env.CONTACT_EMAIL) {
      console.error("Missing contact form environment variables.");

      return res.status(500).json({
        success: false,
        message: "Email service is not configured."
      });
    }

    // Send email through Resend
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: "Raceway Electric <forms@topherdesigns.com>",
        to: [process.env.CONTACT_EMAIL],
        reply_to: email,
        subject: `New Website Inquiry - ${first_name} ${last_name}`,
        text: `
New Raceway Electric contact form submission

Name: ${first_name} ${last_name}
Email: ${email}
Phone: ${phone}
Service: ${service}

Message:
${message || "No message provided."}
        `
      })
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("Resend error:", result);

      return res.status(502).json({
        success: false,
        message: "Unable to send your message right now."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Message sent successfully!"
    });

  } catch (error) {
    console.error("Contact form error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again."
    });
  }
}
