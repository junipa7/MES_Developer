/* ======================================================================
   공정 21, 31, 32, 33, 41, 61, 71, 72 삭제 및 관련 테이블 정리

   실행 전: MES 서버(자동 생산 처리 포함)를 중지하고 DB를 백업하세요.
   실행 방법
     1) @DryRun = 1 로 실행 → 결과만 보여주고 모두 되돌립니다.
     2) 결과를 확인한 뒤 @DryRun = 0 으로 바꿔 실행 → 실제로 반영합니다.

   처리 내용
     - RoutingProcess : 삭제 공정의 단계를 제거하고 앞뒤 단계(PrevNo/NextNo)를 연결
                        '완료' 전용 공정인데 '시작'만 있는 단계는 '완료'로 변경
                        (라우팅 1000의 20, 40, 60. 완료를 담당하던 21, 41, 61이 없어지기 때문)
     - Lot            : 삭제 단계에서 대기 중인 LOT를 남아 있는 단계로 이동
     - Machine        : 삭제 공정의 설비 삭제
     - ManagementSpec : 삭제 공정의 기종별 사양 삭제
     - Process        : 공정 삭제
   실적이나 이력, BOM, 불량코드, 직원이 삭제 대상을 참조하면 아무것도 바꾸지 않고 중단합니다.
   변경 전 데이터는 dbo.BK_ProcRemove_* 테이블에 남습니다.
   ====================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @DryRun bit = 1;                    -- 1: 시험 실행(되돌림), 0: 실제 반영
DECLARE @EventUser varchar(50) = 'SYSTEM';
DECLARE @Now datetime = GETDATE();
DECLARE @Count int, @Loop int = 0, @Msg nvarchar(2000);

DECLARE @Del table (Process int PRIMARY KEY);
INSERT INTO @Del VALUES (21), (31), (32), (33), (41), (61), (71), (72);

BEGIN TRY
    BEGIN TRANSACTION;

    /* ---------- 1. 참조 검사: 하나라도 있으면 중단 ---------- */
    SELECT @Msg = STRING_AGG(CONCAT(x.Name, ' ', x.Cnt, N'건'), ', ')
    FROM (
        SELECT N'공정실적' AS Name, COUNT(*) AS Cnt FROM dbo.ProcessResult WHERE Process IN (SELECT Process FROM @Del)
        UNION ALL SELECT N'공정실적 이력', COUNT(*) FROM dbo.ProcessResultHistory WHERE Process IN (SELECT Process FROM @Del)
        UNION ALL SELECT N'BOM', COUNT(*) FROM dbo.BillOfMaterial WHERE Process IN (SELECT Process FROM @Del)
        UNION ALL SELECT N'불량코드', COUNT(*) FROM dbo.Defect WHERE Process IN (SELECT Process FROM @Del)
        UNION ALL SELECT N'직원', COUNT(*) FROM dbo.Employee WHERE Process IN (SELECT Process FROM @Del)
        UNION ALL SELECT N'사용 중이거나 중지된 설비', COUNT(*) FROM dbo.Machine
            WHERE Process IN (SELECT Process FROM @Del) AND Status <> 'WAIT'
        UNION ALL SELECT N'설비 중지 이력', COUNT(*) FROM dbo.MachineStop s
            JOIN dbo.Machine m ON m.Machine = s.Machine WHERE m.Process IN (SELECT Process FROM @Del)
        UNION ALL SELECT N'설비 Loss', COUNT(*) FROM dbo.MachineLoss s
            JOIN dbo.Machine m ON m.Machine = s.Machine WHERE m.Process IN (SELECT Process FROM @Del)
        UNION ALL SELECT N'설비 계획', COUNT(*) FROM dbo.MachinePlan s
            JOIN dbo.Machine m ON m.Machine = s.Machine WHERE m.Process IN (SELECT Process FROM @Del)
        UNION ALL SELECT N'재작업 경로', COUNT(*) FROM dbo.RoutingProcess a
            JOIN dbo.RoutingProcess b ON b.RoutingNo = a.ReworkNo
            WHERE b.Process IN (SELECT Process FROM @Del) AND a.Process NOT IN (SELECT Process FROM @Del)
    ) x
    WHERE x.Cnt > 0;

    IF @Msg IS NOT NULL
    BEGIN
        SET @Msg = CONCAT(N'삭제할 공정을 참조하는 데이터가 있어 중단합니다: ', @Msg);
        THROW 50001, @Msg, 1;
    END;

    /* ---------- 2. 변경 전 데이터 보관 ---------- */
    IF OBJECT_ID('dbo.BK_ProcRemove_Process') IS NOT NULL
        THROW 50002, N'백업 테이블(dbo.BK_ProcRemove_*)이 이미 있습니다. 이전 실행 결과를 확인하고 이름을 바꾸거나 삭제한 뒤 실행하세요.', 1;

    SELECT * INTO dbo.BK_ProcRemove_Process        FROM dbo.Process        WHERE Process IN (SELECT Process FROM @Del);
    SELECT * INTO dbo.BK_ProcRemove_RoutingProcess FROM dbo.RoutingProcess;
    SELECT * INTO dbo.BK_ProcRemove_Machine        FROM dbo.Machine        WHERE Process IN (SELECT Process FROM @Del);
    SELECT * INTO dbo.BK_ProcRemove_ManagementSpec FROM dbo.ManagementSpec WHERE Process IN (SELECT Process FROM @Del);
    SELECT l.* INTO dbo.BK_ProcRemove_Lot
    FROM dbo.Lot l WITH (UPDLOCK, HOLDLOCK)
        JOIN dbo.RoutingProcess r ON r.RoutingNo = l.RoutingNo
    WHERE r.Process IN (SELECT Process FROM @Del);

    /* ---------- 3. 라우팅 연결: 연속으로 삭제되는 단계가 있어 더 바뀌지 않을 때까지 반복 ---------- */
    SET @Count = 1;
    WHILE @Count > 0
    BEGIN
        SET @Loop += 1;
        IF @Loop > 100
            THROW 50003, N'라우팅이 순환하도록 연결되어 있어 중단합니다.', 1;

        UPDATE a SET NextNo = b.NextNo, EventTime = @Now, EventUser = @EventUser
        FROM dbo.RoutingProcess a
            JOIN dbo.RoutingProcess b ON b.RoutingNo = a.NextNo
        WHERE b.Process IN (SELECT Process FROM @Del);
        SET @Count = @@ROWCOUNT;

        UPDATE a SET PrevNo = b.PrevNo, EventTime = @Now, EventUser = @EventUser
        FROM dbo.RoutingProcess a
            JOIN dbo.RoutingProcess b ON b.RoutingNo = a.PrevNo
        WHERE b.Process IN (SELECT Process FROM @Del);
        SET @Count += @@ROWCOUNT;
    END;

    /* ---------- 4. '완료' 전용 공정인데 '시작'만 있는 단계를 '완료'로 변경 ---------- */
    DECLARE @Fixed table (RoutingNo int PRIMARY KEY);

    UPDATE r SET Work = '완료', EventTime = @Now, EventUser = @EventUser
    OUTPUT inserted.RoutingNo INTO @Fixed
    FROM dbo.RoutingProcess r
        JOIN dbo.Process p ON p.Process = r.Process
    WHERE r.Work = '시작' AND p.Work = '완료'
      AND r.Process NOT IN (SELECT Process FROM @Del)
      AND NOT EXISTS (SELECT 1 FROM dbo.RoutingProcess x
                      WHERE x.Routing = r.Routing AND x.Process = r.Process AND x.Work = '완료');

    /* ---------- 5. 삭제 단계에 있는 LOT 이동 ----------
       바로 앞 단계가 4번에서 '완료'로 바뀌었으면 그 단계로 되돌려 완료 처리를 받게 한다.
       (시작만 된 상태라서, 건너뛰면 자재가 소진되지 않고 설비도 RUN으로 남는다.)
       그 밖에는 다음에 남아 있는 단계로 보낸다. */
    UPDATE l
    SET RoutingNo = CASE WHEN f.RoutingNo IS NOT NULL THEN f.RoutingNo ELSE r.NextNo END,
        EventTime = @Now, EventUser = @EventUser
    FROM dbo.Lot l
        JOIN dbo.RoutingProcess r ON r.RoutingNo = l.RoutingNo
        LEFT JOIN @Fixed f ON f.RoutingNo = r.PrevNo
    WHERE r.Process IN (SELECT Process FROM @Del);

    /* ---------- 6. 삭제 ---------- */
    DELETE FROM dbo.RoutingProcess WHERE Process IN (SELECT Process FROM @Del);
    DELETE FROM dbo.ManagementSpec WHERE Process IN (SELECT Process FROM @Del);
    DELETE FROM dbo.Machine        WHERE Process IN (SELECT Process FROM @Del);
    DELETE FROM dbo.Process        WHERE Process IN (SELECT Process FROM @Del);

    /* ---------- 7. 결과 검사 ---------- */
    IF EXISTS (SELECT 1 FROM dbo.RoutingProcess a
               WHERE (a.NextNo NOT IN (0, 99999) AND NOT EXISTS (SELECT 1 FROM dbo.RoutingProcess b WHERE b.RoutingNo = a.NextNo))
                  OR (a.PrevNo <> 0 AND NOT EXISTS (SELECT 1 FROM dbo.RoutingProcess b WHERE b.RoutingNo = a.PrevNo)))
        THROW 50004, N'라우팅 연결이 끊어진 단계가 있어 취소합니다.', 1;

    IF EXISTS (SELECT 1 FROM dbo.Lot l JOIN dbo.BK_ProcRemove_Lot k ON k.Lot = l.Lot
               WHERE l.RoutingNo <> 99999
                 AND NOT EXISTS (SELECT 1 FROM dbo.RoutingProcess r WHERE r.RoutingNo = l.RoutingNo))
        THROW 50005, N'존재하지 않는 단계로 이동한 LOT가 있어 취소합니다.', 1;

    /* ---------- 8. 결과 표시 ---------- */
    SELECT N'삭제 건수' AS [구분],
           (SELECT COUNT(*) FROM dbo.BK_ProcRemove_Process)        AS [공정],
           (SELECT COUNT(*) FROM dbo.BK_ProcRemove_RoutingProcess) - (SELECT COUNT(*) FROM dbo.RoutingProcess) AS [라우팅 단계],
           (SELECT COUNT(*) FROM dbo.BK_ProcRemove_Machine)        AS [설비],
           (SELECT COUNT(*) FROM dbo.BK_ProcRemove_ManagementSpec) AS [기종별 사양],
           (SELECT COUNT(*) FROM dbo.BK_ProcRemove_Lot)            AS [이동한 LOT];

    SELECT r.Routing, r.RoutingNo, r.Process, ISNULL(p.Name, N'(미등록 공정)') AS ProcessName, r.Work, r.PrevNo, r.NextNo, r.ReworkNo,
           CASE WHEN f.RoutingNo IS NOT NULL THEN N'시작 → 완료' ELSE '' END AS [작업 변경]
    FROM dbo.RoutingProcess r
        LEFT JOIN dbo.Process p ON p.Process = r.Process
        LEFT JOIN @Fixed f ON f.RoutingNo = r.RoutingNo
    WHERE r.Routing IN (SELECT Routing FROM dbo.BK_ProcRemove_RoutingProcess WHERE Process IN (SELECT Process FROM @Del))
    ORDER BY r.Routing, r.RoutingNo;

    SELECT l.Lot, l.LotStatus, k.RoutingNo AS [이전 단계], l.RoutingNo AS [변경 단계]
    FROM dbo.Lot l JOIN dbo.BK_ProcRemove_Lot k ON k.Lot = l.Lot
    ORDER BY l.Lot;

    IF @DryRun = 1
    BEGIN
        ROLLBACK TRANSACTION;
        PRINT N'시험 실행입니다. 모두 되돌렸습니다. 반영하려면 @DryRun = 0 으로 실행하세요.';
    END
    ELSE
    BEGIN
        COMMIT TRANSACTION;
        PRINT N'반영했습니다. 변경 전 데이터는 dbo.BK_ProcRemove_* 에 있습니다.';
    END;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
