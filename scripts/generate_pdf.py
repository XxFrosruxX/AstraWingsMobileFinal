import os
import sys
import re
from fpdf import FPDF
from fpdf.enums import XPos, YPos

class AstraWingsManualPDF(FPDF):
    def __init__(self, doc_type="Usuario", *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.doc_type = doc_type
        # Configurar márgenes estándar
        self.set_margins(20, 20, 20)
        self.set_auto_page_break(True, 20)
        
        # Registrar fuentes TrueType del sistema Windows para compatibilidad Unicode completa
        try:
            self.add_font("ArialUnicode", "", r"C:\Windows\Fonts\Arial.ttf")
            self.add_font("ArialUnicode", "B", r"C:\Windows\Fonts\Arialbd.ttf")
            self.add_font("ArialUnicode", "I", r"C:\Windows\Fonts\Ariali.ttf")
            self.add_font("ArialUnicode", "BI", r"C:\Windows\Fonts\Arialbi.ttf")
            self.add_font("CourierUnicode", "", r"C:\Windows\Fonts\cour.ttf")
            self.font_family_main = "ArialUnicode"
            self.font_family_code = "CourierUnicode"
        except Exception as e:
            print(f"Warning: No se pudieron cargar las fuentes de Windows: {e}. Usando fuentes básicas.")
            self.font_family_main = "helvetica"
            self.font_family_code = "courier"

    def header(self):
        if self.page_no() == 1:
            return  # Sin encabezado en la portada
        
        self.set_font(self.font_family_main, "B", 8)
        self.set_text_color(100, 116, 139) # slate-500
        title_text = f"ASTRAWINGS  |  MANUAL DE {self.doc_type.upper()}"
        self.cell(0, 8, title_text, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="R")
        
        # Línea divisoria fina debajo del encabezado
        self.set_draw_color(226, 232, 240) # slate-200
        self.set_line_width(0.4)
        self.line(self.l_margin, self.get_y(), self.w - self.r_margin, self.get_y())
        self.ln(4)

    def footer(self):
        if self.page_no() == 1:
            return  # Sin pie de página en la portada
            
        self.set_y(-15)
        # Línea divisoria fina encima del pie de página
        self.set_draw_color(226, 232, 240)
        self.set_line_width(0.4)
        self.line(self.l_margin, self.get_y(), self.w - self.r_margin, self.get_y())
        self.ln(2)
        
        self.set_font(self.font_family_main, "", 8)
        self.set_text_color(100, 116, 139)
        self.cell(0, 10, f"Página {self.page_no()} de {{nb}}", align="C")

    def draw_cover_page(self, title, subtitle):
        self.add_page()
        
        # Fondo azul oscuro (#0F172A)
        self.set_fill_color(15, 23, 42)
        self.rect(0, 0, self.w, self.h, "F")
        
        # Adorno lateral en color Dorado (#D97706)
        self.set_fill_color(217, 119, 6)
        self.rect(0, 0, 8, self.h, "F")
        self.rect(8, 0, self.w, 15, "F")
        
        # Título principal de la aplicación
        self.set_y(70)
        self.set_font(self.font_family_main, "B", 44)
        self.set_text_color(255, 255, 255)
        self.cell(0, 20, "ASTRAWINGS", new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        
        # Separador decorativo en azul brillante (#2563EB)
        self.set_fill_color(37, 99, 235)
        self.rect(self.w/2 - 40, self.get_y() + 5, 80, 4, "F")
        self.ln(20)
        
        # Título del documento
        self.set_font(self.font_family_main, "B", 24)
        self.set_text_color(255, 255, 255)
        self.cell(0, 15, title, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        
        # Subtítulo del documento
        self.set_font(self.font_family_main, "I", 14)
        self.set_text_color(217, 119, 6) # Dorado
        self.cell(0, 10, subtitle, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        
        # Información de pie de portada
        self.set_y(self.h - 60)
        self.set_font(self.font_family_main, "", 10)
        self.set_text_color(148, 163, 184) # slate-400
        self.cell(0, 6, "Plataforma: React Native (Expo) & C# Microservices", new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        self.cell(0, 6, "Versión del Software: 1.0.0", new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        self.cell(0, 6, "Fecha de Publicación: Junio 2026", new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
        
        # Iniciar la primera página de contenido real
        self.add_page()

def write_styled_paragraph(pdf, text, font_size=10):
    # Reemplazar caracteres de viñetas raras o escapes
    text = text.replace("&rarr;", "->").replace("➔", "->").replace("→", "->")
    
    # Tokenizar el texto buscando negritas (**text**), códigos (`code`) y enlaces ([text](url))
    # Para hacerlo robusto, usamos una expresión regular
    pattern = r'(\*\*.*?\*\*|`.*?`|\[.*?\]\(.*?\))'
    tokens = re.split(pattern, text)
    
    for token in tokens:
        if not token:
            continue
        
        if token.startswith("**") and token.endswith("**"):
            # Negrita
            clean_token = token[2:-2]
            pdf.set_font(pdf.font_family_main, "B", font_size)
            pdf.write(5, clean_token)
        elif token.startswith("`") and token.endswith("`"):
            # Monoespacio / Código inline
            clean_token = token[1:-1]
            pdf.set_font(pdf.font_family_code, "", font_size - 1)
            pdf.set_text_color(225, 29, 72) # rose-600
            pdf.write(5, f" {clean_token} ")
            pdf.set_text_color(51, 65, 85) # restaurar color normal
        elif token.startswith("[") and "](" in token and token.endswith(")"):
            # Enlace
            match = re.match(r'\[(.*?)\]\((.*?)\)', token)
            if match:
                link_text, url = match.groups()
                pdf.set_font(pdf.font_family_main, "U", font_size)
                pdf.set_text_color(37, 99, 235) # azul primary
                pdf.write(5, link_text, link=url)
                pdf.set_text_color(51, 65, 85) # restaurar
        else:
            # Texto Normal
            pdf.set_font(pdf.font_family_main, "", font_size)
            pdf.write(5, token)
            
    # Salto de línea al final del párrafo
    pdf.ln(5)

def render_markdown_to_pdf(markdown_path, output_pdf_path, doc_type, cover_title, cover_subtitle):
    print(f"Procesando {markdown_path}...")
    
    pdf = AstraWingsManualPDF(doc_type=doc_type)
    pdf.alias_nb_pages()
    
    # Dibujar la portada
    pdf.draw_cover_page(cover_title, cover_subtitle)
    
    # Leer el archivo markdown
    with open(markdown_path, "r", encoding="utf-8") as f:
        lines = f.readlines()
        
    in_code_block = False
    code_lines = []
    in_list = False
    
    i = 0
    while i < len(lines):
        line = lines[i].rstrip('\n')
        
        # Manejo de bloque de código
        if line.strip().startswith("```"):
            if in_code_block:
                # Renderizar bloque de código
                pdf.ln(2)
                pdf.set_font(pdf.font_family_code, "", 8.5)
                pdf.set_fill_color(241, 245, 249) # slate-100
                pdf.set_text_color(15, 23, 42) # slate-900
                pdf.set_draw_color(203, 213, 225) # slate-300
                pdf.set_line_width(0.2)
                
                # Unir líneas de código
                code_text = "\n".join(code_lines)
                w = pdf.w - pdf.l_margin - pdf.r_margin
                
                # Guardar posición x e y
                x = pdf.get_x()
                y_start = pdf.get_y()
                
                # Indentar el bloque de código
                pdf.set_x(x + 5)
                old_l_margin = pdf.l_margin
                pdf.l_margin = old_l_margin + 5
                
                pdf.multi_cell(w - 5, 4, code_text, border=1, align="L", fill=True)
                
                pdf.l_margin = old_l_margin
                pdf.set_x(x)
                pdf.ln(4)
                
                in_code_block = False
                code_lines = []
            else:
                in_code_block = True
            i += 1
            continue
            
        if in_code_block:
            code_lines.append(line)
            i += 1
            continue
            
        # Omitir líneas vacías pero cerrar listas si estaban abiertas
        if not line.strip():
            if in_list:
                in_list = False
                pdf.ln(2)
            else:
                pdf.ln(3)
            i += 1
            continue
            
        # Manejo de etiquetas de imágenes
        if line.strip().startswith("[IMAGE:"):
            # Encontrar el nombre del archivo
            match = re.match(r'\[IMAGE:\s*(.*?)\]', line.strip())
            if match:
                image_name = match.group(1).strip()
                image_path = os.path.join(base_dir, "CapturasManual", image_name)
                
                if os.path.exists(image_path):
                    # Cargar la imagen con PIL para obtener dimensiones
                    try:
                        from PIL import Image as PILImage
                        img = PILImage.open(image_path)
                        img_w, img_h = img.size
                        aspect_ratio = img_h / img_w
                        
                        # Ancho deseado en el PDF (por ejemplo, 65mm para pantallas de teléfono)
                        w_val = 65
                        h_val = w_val * aspect_ratio
                        
                        # Comprobar si la imagen cabe en la página actual, si no, agregar salto de página
                        page_height_limit = pdf.h - pdf.b_margin
                        current_y = pdf.get_y()
                        if current_y + h_val > page_height_limit:
                            pdf.add_page()
                            current_y = pdf.get_y()
                            
                        # Centrar la imagen en la página
                        x_pos = (pdf.w - w_val) / 2
                        pdf.image(image_path, x=x_pos, w=w_val)
                        pdf.ln(h_val + 2) # avanzar y + padding
                        
                        # Agregar pie de foto en cursiva gris centrado
                        pdf.set_font(pdf.font_family_main, "I", 8)
                        pdf.set_text_color(148, 163, 184) # slate-400
                        caption = f"Captura: {image_name.replace('WhatsApp Image ', '').replace('.jpeg', '')}"
                        pdf.cell(0, 5, caption, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="C")
                        pdf.ln(4)
                        pdf.set_text_color(51, 65, 85) # restaurar normal
                    except Exception as e:
                        print(f"Error al procesar la imagen {image_name}: {e}")
                else:
                    print(f"Advertencia: La imagen no existe en la ruta: {image_path}")
            i += 1
            continue

        # H1 Heading (Título principal de sección)
        if line.startswith("# "):
            title = line[2:].strip()
            
            # Forzar salto de página si ya estamos avanzados en la página actual
            if pdf.page_no() > 2 or (pdf.page_no() == 2 and pdf.get_y() > 40):
                pdf.add_page()
                
            pdf.ln(4)
            pdf.set_font(pdf.font_family_main, "B", 18)
            pdf.set_text_color(15, 23, 42) # slate-900
            
            # Dibujar un pequeño rectángulo de adorno al lado izquierdo
            x = pdf.get_x()
            y = pdf.get_y()
            pdf.set_fill_color(37, 99, 235) # azul primary
            pdf.rect(x, y, 4, 8, "F")
            pdf.set_x(x + 8)
            
            pdf.cell(0, 8, title, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            
            # Dibujar línea azul horizontal debajo del título
            pdf.set_draw_color(37, 99, 235)
            pdf.set_line_width(0.8)
            pdf.line(pdf.l_margin, pdf.get_y() + 2, pdf.w - pdf.r_margin, pdf.get_y() + 2)
            pdf.ln(6)
            i += 1
            continue
            
        # H2 Heading (Subtítulo principal)
        if line.startswith("## "):
            title = line[3:].strip()
            pdf.ln(4)
            pdf.set_font(pdf.font_family_main, "B", 14)
            pdf.set_text_color(37, 99, 235) # azul primary
            pdf.cell(0, 6, title, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.ln(3)
            i += 1
            continue
            
        # H3 Heading (Subtítulo secundario)
        if line.startswith("### "):
            title = line[4:].strip()
            pdf.ln(3)
            pdf.set_font(pdf.font_family_main, "B", 11)
            pdf.set_text_color(217, 119, 6) # Dorado
            pdf.cell(0, 5, title, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.ln(2)
            i += 1
            continue
            
        # H4 Heading (Etiqueta o título de archivo)
        if line.startswith("#### "):
            title = line[5:].strip()
            pdf.ln(2)
            pdf.set_font(pdf.font_family_main, "B", 10)
            pdf.set_text_color(71, 85, 105) # slate-600
            pdf.cell(0, 5, title, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.ln(1)
            i += 1
            continue
            
        # Regla horizontal
        if line.strip() == "---":
            pdf.ln(3)
            pdf.set_draw_color(226, 232, 240)
            pdf.set_line_width(0.5)
            pdf.line(pdf.l_margin, pdf.get_y(), pdf.w - pdf.r_margin, pdf.get_y())
            pdf.ln(4)
            i += 1
            continue
            
        # Bloque de citas / Alertas (Blockquotes)
        if line.strip().startswith("> "):
            pdf.set_font(pdf.font_family_main, "", 9.5)
            alert_text = line.strip()[2:].strip()
            
            # Agrupar múltiples líneas del mismo blockquote
            next_i = i + 1
            while next_i < len(lines) and lines[next_i].strip().startswith("> "):
                alert_text += "\n" + lines[next_i].strip()[2:].strip()
                next_i += 1
            i = next_i - 1 # Adelantar cursor del bucle
            
            # Configuración por tipo de alerta
            border_color = (37, 99, 235)  # azul por defecto (NOTE)
            bg_color = (239, 246, 255)
            text_color = (30, 58, 138)
            
            if "[!IMPORTANT]" in alert_text:
                alert_text = alert_text.replace("[!IMPORTANT]", "").strip()
                border_color = (217, 119, 6) # dorado/naranja
                bg_color = (255, 251, 235)
                text_color = (120, 53, 4)
            elif "[!WARNING]" in alert_text or "[!CAUTION]" in alert_text:
                alert_text = alert_text.replace("[!WARNING]", "").replace("[!CAUTION]", "").strip()
                border_color = (239, 68, 68) # rojo
                bg_color = (254, 242, 242)
                text_color = (153, 27, 27)
            elif "[!NOTE]" in alert_text:
                alert_text = alert_text.replace("[!NOTE]", "").strip()
                border_color = (71, 85, 105) # gris slate
                bg_color = (248, 250, 252)
                text_color = (51, 65, 85)
            
            pdf.set_fill_color(*bg_color)
            pdf.set_text_color(*text_color)
            
            w = pdf.w - pdf.l_margin - pdf.r_margin
            x = pdf.get_x()
            y_before = pdf.get_y()
            
            # Dibujar la celda con el fondo
            pdf.set_x(x + 5)
            old_l_margin = pdf.l_margin
            pdf.l_margin = old_l_margin + 5
            pdf.multi_cell(w - 5, 5, alert_text, border=0, align="L", fill=True)
            pdf.l_margin = old_l_margin
            y_after = pdf.get_y()
            
            # Dibujar una línea vertical gruesa en la izquierda del bloque
            pdf.set_draw_color(*border_color)
            pdf.set_line_width(1.5)
            pdf.line(x + 1, y_before, x + 1, y_after)
            
            pdf.ln(3)
            i += 1
            continue
            
        # Elementos de lista
        if line.strip().startswith("* ") or line.strip().startswith("- "):
            pdf.set_font(pdf.font_family_main, "", 10)
            pdf.set_text_color(51, 65, 85) # slate-700
            
            item_text = line.strip()[2:].strip()
            indent = 8
            # Listas anidadas
            if line.startswith("    ") or line.startswith("\t"):
                indent = 16
                
            pdf.set_x(pdf.l_margin + indent)
            # Imprimir viñeta
            pdf.cell(5, 5, "-", new_x=XPos.RIGHT, new_y=YPos.TOP)
            
            # Sangrar el margen izquierdo temporalmente para que el texto alineado no vuelva debajo de la viñeta
            old_l_margin = pdf.l_margin
            pdf.l_margin = old_l_margin + indent + 5
            
            write_styled_paragraph(pdf, item_text, 10)
            
            pdf.l_margin = old_l_margin
            pdf.ln(1)
            in_list = True
            i += 1
            continue
            
        # Párrafo Estándar
        pdf.set_font(pdf.font_family_main, "", 10)
        pdf.set_text_color(51, 65, 85) # slate-700
        write_styled_paragraph(pdf, line, 10)
        pdf.ln(1.5)
        i += 1

    # Guardar el archivo PDF final
    pdf.output(output_pdf_path)
    print(f"¡Éxito! PDF generado en: {output_pdf_path}")

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    docs_dir = os.path.join(base_dir, "docs")
    
    # 1. Generar Manual de Usuario
    usuario_md = os.path.join(docs_dir, "Manual_Usuario.md")
    usuario_pdf = os.path.join(base_dir, "Manual_de_Usuario.pdf")
    render_markdown_to_pdf(
        markdown_path=usuario_md,
        output_pdf_path=usuario_pdf,
        doc_type="Usuario",
        cover_title="MANUAL DE USUARIO",
        cover_subtitle="Guía completa para la reserva, gestión y personalización de vuelos"
    )
    
    # 2. Generar Manual Técnico
    tecnico_md = os.path.join(docs_dir, "Manual_Tecnico.md")
    tecnico_pdf = os.path.join(base_dir, "Manual_Tecnico.pdf")
    render_markdown_to_pdf(
        markdown_path=tecnico_md,
        output_pdf_path=tecnico_pdf,
        doc_type="Técnico",
        cover_title="MANUAL TÉCNICO DE SISTEMAS",
        cover_subtitle="Especificaciones de arquitectura, servicios y flujos de desarrollo"
    )
