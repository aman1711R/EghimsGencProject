package com.genc.eghims.report;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/report")
public class ReportController {

    private static final Logger logger = LoggerFactory.getLogger(ReportController.class);

    @Autowired
    private ReportService reportService;

    private ResponseEntity<byte[]> buildReportResponse(String reportType, String format) throws Exception {
        logger.info("Generating report. Type: {}, Format: {}", reportType, format);

        byte[] data = reportService.exportReport(reportType, format);

        String filename = reportType + "_report." + ("pdf".equalsIgnoreCase(format) ? "pdf" : "xlsx");
        MediaType mediaType = "pdf".equalsIgnoreCase(format)
                ? MediaType.APPLICATION_PDF
                : MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

        logger.info("Report generated successfully: {}", filename);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + filename)
                .contentType(mediaType)
                .body(data);
    }

    //generate employee report
    @GetMapping("/employee")
    public ResponseEntity<byte[]> generateEmployeeReport(@RequestParam String format, HttpSession httpSession) throws Exception {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Employee report request received. Role: {}", role);

        if (role.equals("EMPLOYEE")) {
            logger.warn("Access denied for EMPLOYEE role to generate employee report.");
            String message = "Access Restricted";
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(message.getBytes());
        }

        return buildReportResponse("employee", format);
    }

    //generate policy report
    @GetMapping("/policy")
    public ResponseEntity<byte[]> generatePolicyReport(@RequestParam String format, HttpSession httpSession) throws Exception {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Policy report request received. Role: {}", role);

        if (role.equals("EMPLOYEE")) {
            logger.warn("Access denied for EMPLOYEE role to generate policy report.");
            String message = "Access Restricted";
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(message.getBytes());
        }

        return buildReportResponse("policy", format);
    }

    //Export report
    @GetMapping("/export")
    public ResponseEntity<byte[]> exportReport(@RequestParam String reportType, @RequestParam String format, HttpSession httpSession) throws Exception {
        String role = (String) httpSession.getAttribute("Role");
        logger.info("Generic report export request. Type: {}, Format: {}, Role: {}", reportType, format, role);

        if (role.equals("EMPLOYEE")) {
            logger.warn("Access denied for EMPLOYEE role to export report: {}", reportType);
            String message = "Access Restricted";
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(message.getBytes());
        }

        return buildReportResponse(reportType, format);
    }
}