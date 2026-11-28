package db.migration;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Desplaza las fechas del seed para que la fecha de referencia del dataset
 * coincida con CURRENT_DATE (H2 y MySQL).
 *
 * La fecha de referencia se lee del comentario {@code ref_date=} de
 * {@code V2__seed_data.sql} (generado por {@code scripts/generate_seed.py}).
 */
public class V3__Shift_seed_dates extends BaseJavaMigration {

    @Override
    public void migrate(Context context) throws Exception {
        Connection connection = context.getConnection();
        LocalDate refDate = readRefDate();
        long days = ChronoUnit.DAYS.between(refDate, LocalDate.now());
        if (days == 0) {
            return;
        }

        boolean mysql = isMysql(connection);
        try (Statement statement = connection.createStatement()) {
            if (mysql) {
                String interval = days + " DAY";
                statement.executeUpdate(
                        "UPDATE audit SET fecha = DATE_ADD(fecha, INTERVAL " + interval + ")");
                statement.executeUpdate(
                        "UPDATE issue SET opened_at = DATE_ADD(opened_at, INTERVAL " + interval + "),"
                                + " due_date = DATE_ADD(due_date, INTERVAL " + interval + "),"
                                + " closed_at = DATE_ADD(closed_at, INTERVAL " + interval + ")");
                statement.executeUpdate(
                        "UPDATE issue_history SET changed_at = DATE_ADD(changed_at, INTERVAL " + interval + ")");
            } else {
                String dayLit = Long.toString(days);
                statement.executeUpdate(
                        "UPDATE audit SET fecha = DATEADD('DAY', " + dayLit + ", fecha)");
                statement.executeUpdate(
                        "UPDATE issue SET opened_at = DATEADD('DAY', " + dayLit + ", opened_at),"
                                + " due_date = DATEADD('DAY', " + dayLit + ", due_date),"
                                + " closed_at = DATEADD('DAY', " + dayLit + ", closed_at)");
                statement.executeUpdate(
                        "UPDATE issue_history SET changed_at = DATEADD('DAY', " + dayLit + ", changed_at)");
            }
        }
    }

    static LocalDate readRefDate() throws Exception {
        InputStream in = V3__Shift_seed_dates.class.getClassLoader()
                .getResourceAsStream("db/migration/V2__seed_data.sql");
        if (in == null) {
            throw new IllegalStateException("No se encuentra V2__seed_data.sql");
        }
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            for (int i = 0; i < 12; i++) {
                String line = reader.readLine();
                if (line == null) {
                    break;
                }
                int idx = line.indexOf("ref_date=");
                if (idx >= 0) {
                    String raw = line.substring(idx + "ref_date=".length()).trim().split("\\s+")[0];
                    return LocalDate.parse(raw);
                }
            }
        }
        throw new IllegalStateException(
                "No hay ref_date= en V2__seed_data.sql; debe coincidir con REF_DATE de generate_seed.py");
    }

    private static boolean isMysql(Connection connection) throws Exception {
        DatabaseMetaData meta = connection.getMetaData();
        String product = meta.getDatabaseProductName();
        if (product == null) {
            return false;
        }
        String normalized = product.toLowerCase();
        return normalized.contains("mysql") || normalized.contains("mariadb");
    }
}
